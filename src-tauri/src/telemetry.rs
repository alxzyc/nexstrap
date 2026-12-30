use crate::{game::GameAdapter, storage::*};
use serde::{Deserialize, Serialize};
use std::path::Path;
use sysinfo::{Disks, ProcessRefreshKind, ProcessesToUpdate, System};

#[derive(Serialize)]
pub struct Gpu {
    pub model: String,
    pub vram: u64,
    pub shared: u64,
}
#[cfg(windows)]
fn graphics() -> Vec<Gpu> {
    use windows::Win32::Graphics::Dxgi::{CreateDXGIFactory1, IDXGIFactory1};
    let mut list = vec![];
    // DXGI owns the adapter handles. Description contains fixed-size UTF-16.
    let Ok(factory) = (unsafe { CreateDXGIFactory1::<IDXGIFactory1>() }) else {
        return list;
    };
    for i in 0..16 {
        let Ok(adapter) = (unsafe { factory.EnumAdapters1(i) }) else {
            break;
        };
        if let Ok(d) = unsafe { adapter.GetDesc1() }
            && d.Flags & 2 == 0
        {
            list.push(Gpu {
                model: String::from_utf16_lossy(&d.Description)
                    .trim_end_matches('\0')
                    .into(),
                vram: d.DedicatedVideoMemory as u64,
                shared: d.SharedSystemMemory as u64,
            })
        }
    }
    list
}
#[cfg(not(windows))]
fn graphics() -> Vec<Gpu> {
    vec![]
}

#[derive(Serialize)]
pub struct Hardware {
    pub cpu: String,
    pub logical: usize,
    pub cores: Option<usize>,
    pub mhz: u64,
    pub ram: u64,
    pub os: String,
    pub gpus: Vec<Gpu>,
    pub disk: Option<(u64, u64, String)>,
    pub tier: &'static str,
    pub recommended: &'static str,
    pub shared: bool,
}
fn grade(ram: u64, logical: usize, video: Option<u64>) -> (&'static str, &'static str) {
    let gb = ram as f64 / 1073741824.;
    if ram == 0 || logical == 0 {
        return ("unknown", "Balanced");
    }
    if gb < 5. || logical <= 2 {
        return ("Potato", "Potato");
    }
    if gb < 9. && video.is_some_and(|v| v < 2 << 30) || logical < 4 {
        return ("Low End", "Performance");
    }
    if gb < 13. || logical < 8 || video.is_some_and(|v| v < 2 << 30) {
        return ("Entry Level", "Performance");
    }
    if gb >= 28. && logical >= 12 && video.is_some_and(|v| v >= 8 << 30) {
        return ("High End", "Quality");
    }
    ("Mid Range", "Balanced")
}
impl Hardware {
    pub fn detect(path: &Path, s: &mut System) -> Self {
        s.refresh_memory();
        s.refresh_cpu_all();
        let logical = s.cpus().len();
        let cpu = s.cpus().first();
        let gpus = graphics();
        let video = gpus.iter().map(|g| g.vram).max();
        let ram = s.total_memory();
        let (tier, recommended) = grade(ram, logical, video);
        let disks = Disks::new_with_refreshed_list();
        let disk = disks
            .list()
            .iter()
            .filter(|d| path.starts_with(d.mount_point()))
            .max_by_key(|d| d.mount_point().as_os_str().len())
            .map(|d| (d.total_space(), d.available_space(), d.kind().to_string()));
        Hardware {
            cpu: cpu.map_or("", |c| c.brand()).trim().into(),
            logical,
            cores: System::physical_core_count(),
            mhz: cpu.map_or(0, |c| c.frequency()),
            ram,
            os: format!(
                "{} · {}",
                System::long_os_version().unwrap_or_default(),
                System::cpu_arch()
            ),
            gpus,
            disk,
            tier,
            recommended,
            shared: video.is_some_and(|v| v < 2 << 30),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Default)]
pub struct Session {
    pub start: u64,
    pub duration: u64,
    pub peak_ram: u64,
    pub peak_cpu: Option<f32>,
    pub peak_gpu: Option<f32>,
    pub peak_vram: Option<u64>,
    #[serde(default)]
    pub samples: u64,
    #[serde(default)]
    pub avg_ram: f64,
    #[serde(default)]
    pub avg_cpu: Option<f64>,
    #[serde(default)]
    pub avg_gpu: Option<f64>,
    #[serde(default)]
    pub cpu_samples: u64,
    #[serde(default)]
    pub gpu_samples: u64,
    #[serde(default)]
    pub revision: Option<String>,
    #[serde(default)]
    pub loaded: bool,
    pub min_available: u64,
}
#[derive(Serialize)]
pub struct Sample {
    pub running: bool,
    pub cpu: Option<f32>,
    pub available: u64,
    pub game_ram: Option<u64>,
    pub game_cpu: Option<f32>,
    pub game_gpu: Option<f32>,
    pub game_vram: Option<u64>,
    pub own_ram: Option<u64>,
    pub session: Option<Session>,
    pub history: Vec<Session>,
}
#[derive(Default)]
pub struct Monitor {
    pub system: System,
    #[cfg(windows)]
    gpu: Option<crate::gpu::Counters>,
    active: Option<(u32, u64, Session)>,
    last: Option<u64>,
    pub history: Vec<Session>,
}
impl Monitor {
    pub fn refresh(&mut self, adapter: &dyn GameAdapter) -> bool {
        self.refresh_processes();
        self.system.processes().values().any(|p| adapter.matches(p))
    }
    fn refresh_processes(&mut self) {
        self.system.refresh_processes_specifics(
            ProcessesToUpdate::All,
            true,
            ProcessRefreshKind::nothing()
                .with_cpu()
                .with_memory()
                .with_exe(sysinfo::UpdateKind::OnlyIfNotSet),
        );
    }
    pub fn finish(&mut self, dir: &Path) -> Result<()> {
        #[cfg(windows)]
        {
            self.gpu = None;
        }
        if let Some((_, _, session)) = &self.active {
            let mut next = self.history.clone();
            next.insert(0, session.clone());
            next.truncate(50);
            save(&dir.join("history.json"), &next)?;
            self.history = next;
            self.active = None;
        }
        Ok(())
    }
    pub fn sample(
        &mut self,
        adapter: &dyn GameAdapter,
        dir: &Path,
        enabled: bool,
    ) -> Result<Sample> {
        self.refresh_processes();
        let time = now();
        self.system.refresh_memory();
        self.system.refresh_cpu_usage();
        let available = self.system.available_memory();
        let cpu = self
            .last
            .replace(time)
            .filter(|t| time > *t)
            .map(|_| self.system.global_cpu_usage());
        let own_ram = self
            .system
            .process(sysinfo::Pid::from_u32(std::process::id()))
            .map(|p| p.memory());
        let game = self
            .system
            .processes()
            .values()
            .filter(|p| adapter.matches(p))
            .min_by_key(|p| p.pid());
        let running = game.is_some();
        let stats = game.filter(|_| enabled).map(|p| {
            (
                p.pid().as_u32(),
                p.start_time(),
                p.memory(),
                p.cpu_usage() / self.system.cpus().len().max(1) as f32,
            )
        });
        if let Some((pid, start, _)) = &self.active
            && stats.map(|s| (s.0, s.1)) != Some((*pid, *start))
        {
            self.finish(dir)?
        }
        let mut game_cpu = None;
        #[cfg(windows)]
        let (game_gpu, game_vram) = stats
            .and_then(|s| {
                if self.active.is_none() {
                    self.gpu = crate::gpu::Counters::new()
                }
                Some(self.gpu.as_mut()?.read(s.0))
            })
            .unwrap_or_default();
        #[cfg(not(windows))]
        let (game_gpu, game_vram): (Option<f32>, Option<u64>) = (None, None);
        if let Some((pid, start, ram, usage)) = stats {
            if self.active.is_some() && cpu.is_some() {
                game_cpu = Some(usage)
            }
            let (_, _, session) = self.active.get_or_insert_with(|| {
                (
                    pid,
                    start,
                    Session {
                        start: time,
                        revision: adapter.discover().config.map(|c| c.revision),
                        min_available: available,
                        ..Default::default()
                    },
                )
            });
            if !session.loaded
                && matches!(session.samples, 0 | 2 | 5)
                && let Some(rev) = &session.revision
                && let Some(p) = self.system.process(sysinfo::Pid::from_u32(pid))
            {
                session.loaded = adapter.loaded(p, rev);
            }
            session.samples += 1;
            session.avg_ram += (ram as f64 - session.avg_ram) / session.samples as f64;
            for (val, n, mean) in [
                (game_cpu, &mut session.cpu_samples, &mut session.avg_cpu),
                (game_gpu, &mut session.gpu_samples, &mut session.avg_gpu),
            ] {
                if let Some(v) = val {
                    *n += 1;
                    let prev = mean.unwrap_or(0.0);
                    *mean = Some(prev + (v as f64 - prev) / (*n as f64))
                }
            }
            if let Some(v) = game_vram {
                session.peak_vram = Some(session.peak_vram.unwrap_or_default().max(v))
            }
            if let Some(v) = game_gpu {
                session.peak_gpu = Some(session.peak_gpu.unwrap_or_default().max(v))
            }
            session.duration = time.saturating_sub(session.start);
            session.peak_ram = session.peak_ram.max(ram);
            if let Some(v) = game_cpu {
                session.peak_cpu = Some(session.peak_cpu.unwrap_or(0.).max(v))
            }
            session.min_available = session.min_available.min(available);
        }
        Ok(Sample {
            running,
            cpu,
            available,
            game_ram: stats.map(|s| s.2),
            game_cpu,
            game_gpu,
            game_vram,
            own_ram,
            session: self.active.as_ref().map(|t| t.2.clone()),
            history: self.history.clone(),
        })
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn classification() {
        assert_eq!(
            grade(8 << 30, 12, Some(512 << 20)),
            ("Low End", "Performance")
        );
        assert_eq!(grade(32 << 30, 16, Some(12 << 30)).1, "Quality");
        assert_eq!(grade(4 << 30, 8, None).0, "Potato");
        assert_eq!(grade(16 << 30, 8, None).1, "Balanced");
        assert_eq!(grade(0, 0, None).0, "unknown");
    }
}
