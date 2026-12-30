use serde::{Serialize, de::DeserializeOwned};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::{ErrorKind, Read, Write},
    path::Path,
    time::{SystemTime, UNIX_EPOCH},
};
use tempfile::NamedTempFile;

pub type Result<T> = std::result::Result<T, &'static str>;
pub const LIMIT: u64 = 256 * 1024;
pub fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}
pub fn hash(data: Option<&[u8]>) -> String {
    data.map(|d| format!("{:x}", Sha256::digest(d)))
        .unwrap_or_else(|| "missing".into())
}

// Check every existing component, including Windows junctions and dangling links.
pub fn check(path: &Path) -> Result<()> {
    if !path.is_absolute()
        || path
            .components()
            .any(|c| matches!(c, std::path::Component::ParentDir))
    {
        return Err("path");
    }
    for part in path.ancestors() {
        let m = match fs::symlink_metadata(part) {
            Ok(m) => m,
            Err(e) if e.kind() == ErrorKind::NotFound => continue,
            Err(_) => return Err("access"),
        };
        if m.is_symlink() {
            return Err("path");
        }
        #[cfg(windows)]
        {
            use std::os::windows::fs::MetadataExt;
            if m.file_attributes() & 0x400 != 0 {
                return Err("path");
            }
        }
    }
    Ok(())
}
pub fn read(path: &Path, limit: u64) -> Result<Option<Vec<u8>>> {
    check(path)?;
    let file = match fs::File::open(path) {
        Ok(f) => f,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(_) => return Err("access"),
    };
    if !file.metadata().map_err(|_| "access")?.is_file() {
        return Err("path");
    }
    let mut data = Vec::new();
    file.take(limit + 1)
        .read_to_end(&mut data)
        .map_err(|_| "access")?;
    if data.len() > limit as usize {
        return Err("large");
    }
    Ok(Some(data))
}
pub fn load<T: DeserializeOwned + Default>(path: &Path) -> Result<T> {
    match read(path, LIMIT)? {
        Some(b) => serde_json::from_slice(&b).map_err(|_| "damaged"),
        None => Ok(T::default()),
    }
}
pub fn save(path: &Path, value: &impl Serialize) -> Result<()> {
    let bytes = serde_json::to_vec(value).map_err(|_| "invalid")?;
    if bytes.len() > LIMIT as usize {
        return Err("large");
    }
    replace(path, Some(&bytes), None)
}
pub fn replace(path: &Path, bytes: Option<&[u8]>, expected: Option<&str>) -> Result<()> {
    check(path)?;
    let parent = path.parent().ok_or("path")?;
    fs::create_dir_all(parent).map_err(|_| "access")?;
    check(path)?;
    let compare = || -> Result<()> {
        if let Some(token) = expected
            && hash(read(path, LIMIT)?.as_deref()) != token
        {
            return Err("conflict");
        }
        Ok(())
    };
    if let Some(data) = bytes {
        let mut tmp = NamedTempFile::new_in(parent).map_err(|_| "write")?;
        tmp.write_all(data)
            .and_then(|_| tmp.as_file().sync_all())
            .map_err(|_| "write")?;
        check(path)?;
        compare()?;
        tmp.persist(path).map_err(|_| "write")?;
    } else {
        compare()?;
        fs::remove_file(path).map_err(|_| "write")?
    }
    Ok(())
}
