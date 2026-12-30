use super::*;
use serde_json::json;
fn fixture() -> (tempfile::TempDir, Target, PathBuf) {
    let d = tempfile::tempdir().unwrap();
    let t = Target {
        version: "test".into(),
        path: d.path().join("settings.json"),
    };
    let b = d.path().join("backups");
    (d, t, b)
}
fn flags() -> Flags {
    serde_json::from_value(json!({ENABLE:true,TEXTURE:1,MSAA:2})).unwrap()
}
#[test]
fn invalid_input() {
    for f in [
        json!({"other":1}),
        json!({ENABLE:true}),
        json!({TEXTURE:3}),
        json!({MSAA:0}),
        json!({MSAA:"1"}),
        json!({MSAA:3}),
    ] {
        assert!(validate(&serde_json::from_value(f).unwrap()).is_err())
    }
    assert!(serde_json::from_value::<Change>(json!({"action":"repair","path":"bad"})).is_err());
    assert!(serde_json::from_value::<Profile>(json!({"name":"a","flags":{},"cmd":"bad"})).is_err());
}
#[test]
fn prefs_validation() {
    let mut prefs = Preferences::default();
    let p = Profile {
        name: "test".into(),
        flags: flags(),
    };
    prefs.profiles.push(p.clone());
    prefs.active = p.name.clone();
    prefs.validate().unwrap();
    prefs.profiles.push(p);
    assert!(prefs.validate().is_err());
}
#[test]
fn transaction_and_restore() {
    let (_d, t, b) = fixture();
    let old = br#"{"external": [{"preserve":1}],"FIntDebugForceMSAASamples":"4"}"#;
    std::fs::write(&t.path, old).unwrap();
    let c = inspect(&t.path).unwrap();
    assert_eq!(c.flags[MSAA], 4);
    assert_eq!(c.other, 1);
    transact(&b, &t, &c.revision, Change::Apply { flags: flags() }).unwrap();
    let after = inspect(&t.path).unwrap();
    assert_eq!(after.flags, flags());
    assert_eq!(after.other, 1);
    assert_eq!(
        transact(&b, &t, &c.revision, Change::Apply { flags: flags() }),
        Err("conflict")
    );
    let id = backups(&b).unwrap().0[0].id.clone();
    transact(&b, &t, &after.revision, Change::Restore { id }).unwrap();
    assert_eq!(std::fs::read(t.path).unwrap(), old);
}
#[test]
fn missing_and_corrupt() {
    let (_d, t, b) = fixture();
    transact(&b, &t, "missing", Change::Apply { flags: flags() }).unwrap();
    let id = backups(&b).unwrap().0[0].id.clone();
    transact(
        &b,
        &t,
        &inspect(&t.path).unwrap().revision,
        Change::Restore { id },
    )
    .unwrap();
    assert!(!t.path.exists());
    std::fs::write(&t.path, "[").unwrap();
    let c = inspect(&t.path).unwrap();
    assert_eq!(
        transact(&b, &t, &c.revision, Change::Apply { flags: flags() }),
        Err("corrupt")
    );
    transact(&b, &t, &c.revision, Change::Repair {}).unwrap();
    assert_eq!(inspect(&t.path).unwrap().status, "ok");
    assert!(backups(&b).unwrap().0.iter().any(|x| !x.valid));
}
#[test]
fn tampering_and_paths() {
    let (_d, t, b) = fixture();
    assert!(check(&b.join("../x")).is_err());
    assert!(discard(&b, "../x").is_err());
    std::fs::write(&t.path, "{}").unwrap();
    transact(
        &b,
        &t,
        &inspect(&t.path).unwrap().revision,
        Change::Apply { flags: flags() },
    )
    .unwrap();
    let id = backups(&b).unwrap().0[0].id.clone();
    std::fs::write(b.join(format!("{id}.bak")), "{} ").unwrap();
    assert_eq!(backups(&b).unwrap().1, 1);
    assert_eq!(
        transact(
            &b,
            &t,
            &inspect(&t.path).unwrap().revision,
            Change::Restore { id }
        ),
        Err("damaged")
    );
}
#[test]
fn backup_failure_preserves_original() {
    let (_d, t, b) = fixture();
    std::fs::write(&t.path, "{}").unwrap();
    std::fs::write(&b, "blocked").unwrap();
    assert!(
        transact(
            &b,
            &t,
            &inspect(&t.path).unwrap().revision,
            Change::Apply { flags: flags() }
        )
        .is_err()
    );
    assert_eq!(std::fs::read_to_string(t.path).unwrap(), "{}");
}
#[test]
fn native_smoke() {
    let d = tempfile::tempdir().unwrap();
    let mut r = Runtime::init(d.path().to_owned());
    let snap = r.snapshot();
    assert!(r.hardware.ram > 0 && r.hardware.logical > 0);
    let sample = r.monitor.sample(r.game.as_ref(), d.path(), true).unwrap();
    println!(
        "native: status={} logical={} GPUs={} session={} own_mib={:?}",
        snap["game"]["status"],
        r.hardware.logical,
        r.hardware.gpus.len(),
        sample.running,
        sample.own_ram.map(|m| m >> 20)
    );
    r.settings(Preferences::default()).unwrap();
    let p: Preferences = load(&d.path().join("preferences.json")).unwrap();
    p.validate().unwrap();
}
