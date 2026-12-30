use crate::storage::*;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
};

pub const ENABLE: &str = "DFFlagTextureQualityOverrideEnabled";
pub const TEXTURE: &str = "DFIntTextureQualityOverride";
pub const MSAA: &str = "FIntDebugForceMSAASamples";
pub const LEVEL: &str = "DFIntDebugFRMQualityLevelOverride";
pub const MIN_GRASS: &str = "FIntFRMMinGrassDistance";
pub const MAX_GRASS: &str = "FIntFRMMaxGrassDistance";
const MANAGED: [&str; 6] = [ENABLE, TEXTURE, MSAA, LEVEL, MIN_GRASS, MAX_GRASS];
pub type Flags = BTreeMap<String, Value>;
pub fn validate(flags: &Flags) -> Result<()> {
    for (key, value) in flags {
        if !match key.as_str() {
            ENABLE => value.is_boolean(),
            TEXTURE => matches!(value.as_u64(), Some(0..=3)),
            MSAA => matches!(value.as_u64(), Some(1 | 2 | 4 | 8)),
            LEVEL => value.as_u64() == Some(1),
            MIN_GRASS | MAX_GRASS => value.as_u64() == Some(0),
            _ => false,
        } {
            return Err("unsupported");
        }
    }
    if flags.contains_key(MIN_GRASS) != flags.contains_key(MAX_GRASS) {
        return Err("grass");
    }
    if flags.contains_key(TEXTURE) != (flags.get(ENABLE) == Some(&Value::Bool(true))) {
        return Err("pair");
    }
    Ok(())
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Profile {
    pub name: String,
    pub flags: Flags,
}
#[derive(Serialize, Deserialize, Default, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    #[default]
    Pt,
    En,
}
#[derive(Serialize, Deserialize, Default, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Behavior {
    #[default]
    Stay,
    Minimize,
    Close,
}
#[derive(Serialize, Deserialize, Clone)]
#[serde(default, deny_unknown_fields)]
pub struct Preferences {
    pub language: Language,
    pub light: bool,
    pub monitor: bool,
    pub launch: Behavior,
    pub active: String,
    pub profiles: Vec<Profile>,
}
impl Default for Preferences {
    fn default() -> Self {
        Self {
            language: Language::Pt,
            light: false,
            monitor: true,
            launch: Behavior::Stay,
            active: "Balanced".into(),
            profiles: vec![],
        }
    }
}
impl Preferences {
    pub fn validate(&self) -> Result<()> {
        let mut names = vec![
            "Extreme",
            "Potato",
            "Performance",
            "Balanced",
            "Quality",
            "Custom",
        ];
        if self.profiles.len() > 50 {
            return Err("large");
        }
        for p in &self.profiles {
            if p.name.trim() != p.name
                || p.name.is_empty()
                || p.name.chars().count() > 40
                || p.name.chars().any(char::is_control)
                || names.iter().any(|s| s.eq_ignore_ascii_case(&p.name))
            {
                return Err("name");
            }
            validate(&p.flags)?;
            names.push(&p.name)
        }
        if !names.contains(&self.active.as_str()) {
            return Err("name");
        }
        Ok(())
    }
}

#[derive(Serialize, Default)]
pub struct Config {
    pub revision: String,
    pub flags: Flags,
    pub status: &'static str,
    pub other: usize,
}
fn parse(data: Option<&[u8]>) -> Result<Map<String, Value>> {
    match data {
        Some(b) => serde_json::from_slice(b.strip_prefix(&[239, 187, 191]).unwrap_or(b))
            .map_err(|_| "corrupt"),
        None => Ok(Map::new()),
    }
}
#[cfg(any(windows, test))]
pub fn inspect(path: &Path) -> Result<Config> {
    let data = read(path, LIMIT)?;
    let revision = hash(data.as_deref());
    let Ok(mut map) = parse(data.as_deref()) else {
        return Ok(Config {
            revision,
            status: "corrupt",
            ..Default::default()
        });
    };
    let mut flags = Flags::new();
    for key in MANAGED {
        if let Some(mut v) = map.remove(key) {
            if let Some(s) = v.as_str() {
                v = serde_json::from_str(&s.to_ascii_lowercase()).unwrap_or(v)
            }
            if !v.is_boolean() && !v.is_number() {
                v = Value::Null
            }
            flags.insert(key.to_string(), v);
        }
    }
    let status = if data.is_none() {
        "missing"
    } else if validate(&flags).is_err() {
        "invalid"
    } else {
        "ok"
    };
    Ok(Config {
        revision,
        flags,
        status,
        other: map.len(),
    })
}

#[derive(Serialize, Deserialize)]
pub struct Backup {
    pub id: String,
    pub time: u64,
    pub version: String,
    pub before: String,
    pub after: String,
    pub valid: bool,
}
fn snapshot(dir: &Path, id: &str) -> Result<(Backup, Option<Vec<u8>>)> {
    if id.len() != 32 || !id.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err("path");
    }
    let meta = read(&dir.join(format!("{id}.json")), 4096)?.ok_or("damaged")?;
    let mut b: Backup = serde_json::from_slice(&meta).map_err(|_| "damaged")?;
    let data = read(&dir.join(format!("{id}.bak")), LIMIT)?;
    if b.id != id || hash(data.as_deref()) != b.before {
        return Err("damaged");
    }
    b.valid = parse(data.as_deref()).is_ok();
    Ok((b, data))
}
pub fn backups(dir: &Path) -> Result<(Vec<Backup>, usize)> {
    check(dir)?;
    if !dir.exists() {
        return Ok(Default::default());
    }
    let mut items = vec![];
    let mut broken = 0;
    for entry in fs::read_dir(dir).map_err(|_| "access")?.take(256).flatten() {
        let p = entry.path();
        if p.extension().is_some_and(|s| s == "json") {
            match snapshot(dir, &p.file_stem().unwrap_or_default().to_string_lossy()) {
                Ok((b, _)) => items.push(b),
                Err(_) => broken += 1,
            }
        }
    }
    items.sort_by_key(|b| std::cmp::Reverse(b.time));
    Ok((items, broken))
}
pub fn discard(dir: &Path, id: &str) -> Result<()> {
    let (_, data) = snapshot(dir, id)?;
    fs::remove_file(dir.join(format!("{id}.json"))).map_err(|_| "write")?;
    if data.is_some() {
        fs::remove_file(dir.join(format!("{id}.bak"))).map_err(|_| "write")?
    }
    Ok(())
}

#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "lowercase", deny_unknown_fields)]
pub enum Change {
    Apply { flags: Flags },
    Restore { id: String },
    Repair {},
}
pub struct Target {
    pub path: PathBuf,
    pub version: String,
}
pub fn transact(dir: &Path, t: &Target, token: &str, change: Change) -> Result<()> {
    transact_verified(
        dir,
        t,
        token,
        change,
        |path, next| matches!(read(path,LIMIT),Ok(data) if data.as_deref()==next && parse(data.as_deref()).is_ok()),
    )
}
fn transact_verified(
    dir: &Path,
    t: &Target,
    token: &str,
    change: Change,
    verify: impl FnOnce(&Path, Option<&[u8]>) -> bool,
) -> Result<()> {
    let old = read(&t.path, LIMIT)?;
    let before = hash(old.as_deref());
    if token != before {
        return Err("conflict");
    }
    let next = match change {
        Change::Apply { flags } => {
            validate(&flags)?;
            let mut map = parse(old.as_deref())?;
            for k in MANAGED {
                map.remove(k);
            }
            map.extend(flags);
            Some(serde_json::to_vec_pretty(&map).map_err(|_| "invalid")?)
        }
        Change::Repair {} => {
            if parse(old.as_deref()).is_ok() {
                return Err("conflict");
            }
            Some(b"{}".to_vec())
        }
        Change::Restore { id } => {
            let (b, data) = snapshot(dir, &id)?;
            if b.version != t.version || !b.valid {
                return Err("damaged");
            }
            if b.after != before {
                // Older restores may not overwrite unrelated edits since the snapshot.
                let unrelated = |bytes: Option<&[u8]>| -> Result<_> {
                    let mut map = parse(bytes)?;
                    for k in MANAGED {
                        map.remove(k);
                    }
                    Ok(map)
                };
                if unrelated(old.as_deref())? != unrelated(data.as_deref())? {
                    return Err("conflict");
                }
            }
            data
        }
    };
    if next == old {
        return Err("same");
    }
    if next.as_ref().is_some_and(|b| b.len() > LIMIT as usize) {
        return Err("large");
    }
    if backups(dir)?.0.len() >= 40 {
        return Err("full");
    }
    let time = now();
    let after = hash(next.as_deref());
    let id = format!(
        "{:032x}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(|_| "write")?
            .as_nanos()
    );
    let b = Backup {
        id: id.clone(),
        time,
        version: t.version.clone(),
        before,
        after: after.clone(),
        valid: parse(old.as_deref()).is_ok(),
    };
    if let Some(bytes) = &old {
        replace(&dir.join(format!("{id}.bak")), Some(bytes), Some("missing"))?
    }
    save(&dir.join(format!("{id}.json")), &b)?;
    snapshot(dir, &id)?;
    replace(&t.path, next.as_deref(), Some(token))?;
    if !verify(&t.path, next.as_deref()) {
        replace(&t.path, old.as_deref(), Some(&after)).map_err(|_| "rollback")?;
        return Err("write");
    }
    Ok(())
}
#[cfg(test)]
mod verification_tests {
    use super::*;
    #[test]
    fn failed_readback_restores_bytes() {
        let tmp = tempfile::tempdir().unwrap();
        let t = Target {
            path: tmp.path().join("file"),
            version: "fixture".into(),
        };
        let old = br#"{ "keep": 123 }"#;
        std::fs::write(&t.path, old).unwrap();
        let change = Change::Apply {
            flags: Flags::from([(LEVEL.into(), Value::from(1))]),
        };
        let result = transact_verified(
            &tmp.path().join("history"),
            &t,
            &hash(Some(old)),
            change,
            |path, _| {
                assert_ne!(std::fs::read(path).unwrap(), old);
                false
            },
        );
        assert_eq!(result, Err("write"));
        assert_eq!(std::fs::read(&t.path).unwrap(), old);
    }
    #[test]
    fn extreme_bounded() {
        let mut f = Flags::from([
            (LEVEL.into(), Value::from(1)),
            (MIN_GRASS.into(), Value::from(0)),
        ]);
        assert_eq!(validate(&f), Err("grass"));
        f.insert(MAX_GRASS.into(), Value::from(0));
        validate(&f).unwrap();
        for k in [LEVEL, MAX_GRASS, MIN_GRASS] {
            let mut bad = f.clone();
            bad.insert(k.into(), Value::from(-1));
            assert!(validate(&bad).is_err())
        }
    }
}
