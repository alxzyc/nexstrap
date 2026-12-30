//! Explicit manual smoke test. Never launched by cargo test. Does not write settings.
#![allow(dead_code)]
#[path = "../src/config.rs"]
mod config;
#[path = "../src/game.rs"]
mod game;
#[path = "../src/storage.rs"]
mod storage;
use game::{GameAdapter, RobloxAdapter};
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};
fn main() -> Result<(), &'static str> {
    let adapter = RobloxAdapter;
    let g = adapter.discover();
    println!(
        "status={} version={:?} config={:?}",
        g.status,
        g.versions.first(),
        g.config.as_ref().map(|c| c.status)
    );
    let Some(request) = std::env::args().nth(1) else {
        return Ok(());
    };
    if !g.launch {
        return Err("not ready");
    }
    let mut system = System::new();
    let mut refresh = || {
        system.refresh_processes_specifics(
            ProcessesToUpdate::All,
            true,
            ProcessRefreshKind::nothing()
                .with_memory()
                .with_cpu()
                .with_exe(UpdateKind::OnlyIfNotSet),
        );
        system
            .processes()
            .values()
            .find(|p| adapter.matches(p))
            .map(|p| {
                (
                    p.pid(),
                    p.memory(),
                    p.exe()
                        .and_then(|x| x.parent())
                        .map(|x| x.join("ClientSettings/ClientAppSettings.json")),
                )
            })
    };
    if refresh().is_some() {
        return Err("busy");
    }
    adapter.launch(if request == "home" { "" } else { &request })?;
    for _ in 0..40 {
        std::thread::sleep(std::time::Duration::from_secs(1));
        if let Some((pid, _, path)) = refresh() {
            let same = g
                .target
                .as_ref()
                .is_some_and(|t| Some(&t.path) == path.as_ref());
            println!("visible pid={pid} target_match={same}");
            return Ok(());
        }
    }
    Err("no visible player")
}
