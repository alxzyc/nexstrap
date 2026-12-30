use super::*;
struct TestGame(bool);
impl GameAdapter for TestGame {
    fn discover(&self) -> Installation {
        Installation::default()
    }
    fn matches(&self, p: &sysinfo::Process) -> bool {
        self.0 && p.pid().as_u32() == std::process::id()
    }
    fn launch(&self, _: &str) -> Result<()> {
        Err("unsupported")
    }
    fn help(&self) -> Result<()> {
        Err("unsupported")
    }
}

#[test]
fn observe_test_process_then_finish_and_bound_history() {
    let tmp = tempfile::tempdir().unwrap();
    let mut monitor = Monitor::default();
    monitor.history = vec![Session::default(); 50];
    let first = monitor.sample(&TestGame(true), tmp.path(), true).unwrap();
    assert!(first.running && first.game_ram.is_some_and(|r| r > 0));
    assert!(first.game_cpu.is_none());
    let last = monitor.sample(&TestGame(false), tmp.path(), true).unwrap();
    assert!(!last.running && last.session.is_none());
    let records: Vec<Session> = load(&tmp.path().join("history.json")).unwrap();
    assert_eq!(records.len(), 50);
    assert_eq!(records[0].peak_ram, first.game_ram.unwrap());
    let paused = monitor.sample(&TestGame(true), tmp.path(), false).unwrap();
    assert!(paused.running && paused.game_ram.is_none() && paused.session.is_none());
}
#[test]
fn oversized_and_failed_write() {
    let tmp = tempfile::tempdir().unwrap();
    let path = tmp.path().join("oversized");
    std::fs::write(&path, vec![0; LIMIT as usize + 1]).unwrap();
    assert_eq!(read(&path, LIMIT), Err("large"));
    assert_eq!(replace(&path, Some(b"{}"), Some("missing")), Err("large"));
    assert_eq!(std::fs::metadata(&path).unwrap().len(), LIMIT + 1);
}
#[test]
fn invalid_preferences_recovery_keeps_bytes() {
    let tmp = tempfile::tempdir().unwrap();
    std::fs::write(tmp.path().join("preferences.json"), "{").unwrap();
    let mut runtime = Runtime::init(tmp.path().into());
    assert!(runtime.prefs_broken);
    runtime.settings(Preferences::default()).unwrap();
    let entry = std::fs::read_dir(tmp.path())
        .unwrap()
        .flatten()
        .find(|x| x.path().extension().is_some_and(|s| s == "bak"))
        .unwrap();
    assert_eq!(std::fs::read(entry.path()).unwrap(), b"{");
}
