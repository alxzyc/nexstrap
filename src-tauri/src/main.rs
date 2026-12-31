#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod config;
mod game;
#[cfg(windows)]
mod gpu;
#[cfg(test)]
mod session_tests;
mod storage;
mod telemetry;
#[cfg(test)]
mod tests;

use config::*;
use game::*;
use serde::{Deserialize, Serialize};
use std::{path::PathBuf, sync::Mutex};
use storage::*;
use tauri::{Manager, State};
use telemetry::*;

struct Runtime {
    dir: PathBuf,
    game: Box<dyn GameAdapter>,
    monitor: Monitor,
    prefs: Preferences,
    hardware: Hardware,
    errors: Vec<&'static str>,
    prefs_broken: bool,
    last_launch: u64,
}
type Shared = Mutex<Runtime>;
impl Runtime {
    fn init(dir: PathBuf) -> Self {
        let mut monitor = Monitor::default();
        let mut errors = vec![];
        let prefs = load::<Preferences>(&dir.join("preferences.json")).and_then(|p| {
            p.validate()?;
            Ok(p)
        });
        let prefs_broken = prefs.is_err();
        if prefs_broken {
            errors.push("prefs")
        }
        monitor.history = load(&dir.join("history.json")).unwrap_or_else(|_| {
            errors.push("history");
            vec![]
        });
        monitor.history.truncate(50);
        let hardware = Hardware::detect(&dir, &mut monitor.system);
        Self {
            dir,
            game: Box::new(RobloxAdapter),
            monitor,
            prefs: prefs.unwrap_or_default(),
            hardware,
            errors,
            prefs_broken,
            last_launch: 0,
        }
    }
    fn settings(&mut self, p: Preferences) -> Result<()> {
        p.validate()?;
        let file = self.dir.join("preferences.json");
        if self.prefs_broken
            && let Some(raw) = read(&file, LIMIT)?
        {
            replace(
                &self.dir.join(format!("preferences-{}.bak", now())),
                Some(&raw),
                Some("missing"),
            )?;
        }
        save(&file, &p)?;
        self.prefs = p;
        self.prefs_broken = false;
        Ok(())
    }
    fn snapshot(&mut self) -> serde_json::Value {
        let (list, damaged) = backups(&self.dir.join("backups")).unwrap_or_else(|_| (vec![], 1));
        serde_json::json!({"game":self.game.discover(),"prefs":self.prefs,"hardware":self.hardware,"backups":list,"damaged":damaged,"errors":self.errors,"version":env!("CARGO_PKG_VERSION")})
    }
}
fn run<T>(state: State<'_, Shared>, f: impl FnOnce(&mut Runtime) -> Result<T>) -> Result<T> {
    let mut r = state.lock().map_err(|_| "busy")?;
    let result = f(&mut r);
    if let Err(e) = &result {
        tracing::warn!(code = *e, "operation failed");
        r.errors.insert(0, e);
        r.errors.truncate(8);
    }
    result
}
#[tauri::command]
async fn snapshot(state: State<'_, Shared>) -> Result<serde_json::Value> {
    run(state, |r| Ok(r.snapshot()))
}
#[tauri::command]
async fn sample(state: State<'_, Shared>) -> Result<Sample> {
    run(state, |r| {
        r.monitor.sample(r.game.as_ref(), &r.dir, r.prefs.monitor)
    })
}
#[tauri::command]
async fn preferences(state: State<'_, Shared>, prefs: Preferences) -> Result<()> {
    run(state, |r| r.settings(prefs))
}
#[tauri::command]
async fn launch(state: State<'_, Shared>, window: tauri::Window, link: String) -> Result<()> {
    let behavior = run(state, |r| {
        if r.monitor.refresh(r.game.as_ref()) || now().saturating_sub(r.last_launch) < 10 {
            return Err("busy");
        }
        r.game.launch(&link)?;
        r.last_launch = now();
        Ok(r.prefs.launch.clone())
    })?;
    match behavior {
        Behavior::Stay => Ok(()),
        Behavior::Minimize => window.minimize(),
        Behavior::Close => window.close(),
    }
    .map_err(|_| "window")
}
#[tauri::command]
async fn help(state: State<'_, Shared>) -> Result<()> {
    run(state, |r| r.game.help())
}
#[tauri::command]
async fn help_resource(resource: String) -> Result<()> {
    game::open_resource(&resource)
}
#[tauri::command]
async fn install_sober() -> Result<()> {
    #[cfg(target_os = "linux")]
    {
        tauri::async_runtime::spawn_blocking(game::install_sober_flatpak)
            .await
            .map_err(|_| "sober_install")?
    }
    #[cfg(not(target_os = "linux"))]
    Err("unsupported")
}
#[tauri::command]
async fn change(
    state: State<'_, Shared>,
    version: String,
    revision: String,
    change: Change,
) -> Result<()> {
    run(state, |r| {
        if r.monitor.refresh(r.game.as_ref()) || now().saturating_sub(r.last_launch) < 10 {
            return Err("busy");
        }
        r.game
            .apply(&r.dir.join("backups"), &version, &revision, change)
    })
}
#[tauri::command]
async fn remove_backup(state: State<'_, Shared>, id: String) -> Result<()> {
    run(state, |r| discard(&r.dir.join("backups"), &id))
}

#[derive(Deserialize, Serialize)]
#[serde(
    rename_all = "lowercase",
    tag = "kind",
    content = "data",
    deny_unknown_fields
)]
enum Export {
    Profile(Profile),
    Flags(Flags),
    Diagnostics,
}
#[tauri::command]
async fn export_json(
    state: State<'_, Shared>,
    app: tauri::AppHandle,
    export: Export,
) -> Result<String> {
    let dir = app.path().download_dir().map_err(|_| "path")?;
    run(state, |r| {
        let (kind, value) = match export {
            Export::Profile(p) => {
                Preferences {
                    profiles: vec![p.clone()],
                    ..Default::default()
                }
                .validate()?;
                ("profile", serde_json::json!(p))
            }
            Export::Flags(f) => {
                validate(&f)?;
                ("flags", serde_json::json!(f))
            }
            Export::Diagnostics => (
                "diagnostics",
                serde_json::json!({"version":env!("CARGO_PKG_VERSION"),"game":r.game.discover(),"hardware":r.hardware,"history":r.monitor.history,"errors":r.errors}),
            ),
        };
        let name = format!("nexstrap-{kind}-{}.json", now());
        let data = serde_json::to_vec_pretty(&value).map_err(|_| "invalid")?;
        replace(&dir.join(&name), Some(&data), Some("missing"))?;
        Ok(name)
    })
}
fn main() {
    tracing_subscriber::fmt()
        .without_time()
        .with_target(false)
        .init();
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_local_data_dir()?;
            app.manage(Mutex::new(Runtime::init(dir)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            snapshot,
            sample,
            preferences,
            launch,
            help,
            install_sober,
            help_resource,
            change,
            export_json,
            remove_backup
        ])
        .build(tauri::generate_context!())
        .expect("Nexstrap initialization failed")
        .run(|app, event| {
            if matches!(event, tauri::RunEvent::Exit) {
                let state = app.state::<Shared>();
                let _ = run(state, |r| r.monitor.finish(&r.dir));
            }
        });
}
