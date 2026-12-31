use crate::{
    config::{self, Config, Target},
    storage::*,
};
use serde::Serialize;
use std::path::Path;
use sysinfo::Process;

#[derive(Serialize, Default)]
pub struct Installation {
    pub name: &'static str,
    pub versions: Vec<String>,
    pub status: &'static str,
    pub protocol: bool,
    pub launch: bool,
    pub links: bool,
    pub writable: bool,
    pub config: Option<Config>,
    #[serde(skip)]
    pub target: Option<Target>,
}
pub trait GameAdapter: Send + Sync {
    fn discover(&self) -> Installation;
    fn matches(&self, p: &Process) -> bool;
    fn launch(&self, link: &str) -> Result<()>;
    fn help(&self) -> Result<()>;
    fn loaded(&self, _p: &Process, _revision: &str) -> bool {
        false
    }
    fn apply(
        &self,
        backups: &Path,
        version: &str,
        revision: &str,
        change: config::Change,
    ) -> Result<()> {
        let game = self.discover();
        if !game.writable {
            return Err("unsupported");
        }
        let target = game.target.ok_or("missing")?;
        if version != target.version {
            return Err("conflict");
        }
        config::transact(backups, &target, revision, change)
    }
}
pub struct RobloxAdapter;
#[cfg(any(windows, test))]
fn place(input: &str) -> Result<u64> {
    let input = input.trim();
    if input.len() > 512
        || input.contains(['\\', '?', '#', '@', '%'])
        || input.chars().any(char::is_control)
    {
        return Err("link");
    }
    let raw = if let Some(path) = input
        .strip_prefix("https://www.roblox.com/games/")
        .or_else(|| input.strip_prefix("https://roblox.com/games/"))
    {
        let url = url::Url::parse(input).map_err(|_| "link")?;
        if url.query().is_some() || url.fragment().is_some() || path.contains("..") {
            return Err("link");
        }
        path.split('/').next().unwrap_or_default()
    } else {
        input.strip_prefix("roblox://placeId=").unwrap_or(input)
    };
    if !raw.bytes().all(|c| c.is_ascii_digit()) {
        return Err("link");
    }
    raw.parse::<u64>().ok().filter(|n| *n > 0).ok_or("link")
}
#[cfg(any(windows, test))]
fn scan(root: &Path) -> Vec<Target> {
    use std::{fs, io::Read};
    if check(root).is_err() {
        return vec![];
    }
    let Ok(entries) = fs::read_dir(root) else {
        return vec![];
    };
    let mut found = vec![];
    for entry in entries.take(512).flatten() {
        let version = entry.file_name().to_string_lossy().into_owned();
        if !version
            .strip_prefix("version-")
            .is_some_and(|v| v.len() == 16 && v.bytes().all(|c| c.is_ascii_hexdigit()))
        {
            continue;
        }
        let exe = entry.path().join("RobloxPlayerBeta.exe");
        if check(&exe).is_err() || !exe.is_file() {
            continue;
        }
        let mut magic = [0; 2];
        if fs::File::open(&exe)
            .and_then(|mut f| f.read_exact(&mut magic))
            .is_err()
            || magic != *b"MZ"
        {
            continue;
        }
        let path = entry
            .path()
            .join("ClientSettings")
            .join("ClientAppSettings.json");
        found.push((
            exe.metadata().and_then(|m| m.modified()).ok(),
            Target { path, version },
        ));
    }
    found.sort_by_key(|e| std::cmp::Reverse(e.0));
    found.into_iter().map(|e| e.1).collect()
}
pub fn open_resource(resource: &str) -> Result<()> {
    let url = match resource {
        "sober" => "https://vinegarhq.org/Sober/Installation.html",
        "trouble" => "https://vinegarhq.org/Sober/Troubleshooting.html",
        "flatpak" => "https://flatpak.org/setup/",
        "fuse" => "https://docs.appimage.org/user-guide/troubleshooting/fuse.html",
        "webview" => "https://developer.microsoft.com/en-us/microsoft-edge/webview2/",
        "status" => "https://status.roblox.com/",
        "roblox" => "https://www.roblox.com/download",
        "support" => "https://en.help.roblox.com/hc/en-us",
        "release" => "https://github.com/alxzyc/nexstrap/releases/latest",
        "issue" => "https://github.com/alxzyc/nexstrap/issues",
        _ => return Err("unsupported"),
    };
    #[cfg(windows)]
    {
        open(url)
    }
    #[cfg(target_os = "linux")]
    {
        spawn("/usr/bin/xdg-open", &[url])
    }
}

#[test]
fn resource_rejects_arbitrary_destinations() {
    for value in ["https://example.com", "file:///tmp/test", "sober?url=x", ""] {
        assert_eq!(open_resource(value), Err("unsupported"));
    }
}

#[cfg(windows)]
fn open(uri: &str) -> Result<()> {
    use windows::{
        Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL},
        core::{HSTRING, PCWSTR},
    };
    // Only fixed URLs or a reconstructed decimal place ID reach the system handler.
    let value = HSTRING::from(uri);
    let result = unsafe {
        ShellExecuteW(
            None,
            windows::core::w!("open"),
            &value,
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        )
    };
    if result.0 as isize <= 32 {
        Err("launch")
    } else {
        Ok(())
    }
}

#[cfg(windows)]
fn same_exe(a: &Path, b: &Path) -> bool {
    let mut right = b.components();
    a.components().all(|c| {
        right
            .next()
            .is_some_and(|d| c.as_os_str().eq_ignore_ascii_case(d.as_os_str()))
    }) && right.next().is_none()
}

#[cfg(any(test, windows))]
fn handler_exe(command: &str) -> Option<&str> {
    let (exe, args) = command.trim().strip_prefix('"')?.split_once('"')?;
    if !exe.to_ascii_lowercase().ends_with("\\robloxplayerbeta.exe")
        || !matches!(args.trim(), "%1" | "\"%1\"")
    {
        return None;
    }
    Some(exe)
}

#[cfg(windows)]
fn registered_player() -> Option<std::path::PathBuf> {
    use winreg::{
        RegKey,
        enums::{HKEY_CLASSES_ROOT, HKEY_CURRENT_USER},
    };
    let user = RegKey::predef(HKEY_CURRENT_USER);
    let class = user
        .open_subkey(
            r"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\roblox\UserChoice",
        )
        .ok()
        .and_then(|k| k.get_value::<String, _>("ProgId").ok())
        .unwrap_or_else(|| "roblox".into());
    if !class
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'-'))
    {
        return None;
    }
    let key = RegKey::predef(HKEY_CLASSES_ROOT)
        .open_subkey(format!(r"{class}\shell\open\command"))
        .ok()?;
    let command: String = key.get_value("").ok()?;
    Some(handler_exe(&command)?.into())
}

#[cfg(any(windows, test))]
fn confirms_config(prefix: &[u8], expected: &serde_json::Value) -> bool {
    let text = String::from_utf8_lossy(prefix);
    let Some((_, tail)) = text.split_once("LoadClientSettingsFromLocal: \"") else {
        return false;
    };
    let mut stream = serde_json::Deserializer::from_str(tail).into_iter::<serde_json::Value>();
    matches!(stream.next(),Some(Ok(ref v)) if v==expected && v.is_object())
}

#[cfg(windows)]
fn settings_observed(player: &Path, start: u64, revision: &str) -> Result<bool> {
    use std::{fs, io::Read, time::UNIX_EPOCH};
    if revision.len() != 64 || start == 0 {
        return Ok(false);
    }
    let folder = player.parent().ok_or("path")?;
    let path = folder.join("ClientSettings/ClientAppSettings.json");
    let raw = read(&path, LIMIT)?.ok_or("missing")?;
    if hash(Some(&raw)) != revision {
        return Ok(false);
    }
    let settings = serde_json::from_slice(&raw).map_err(|_| "invalid")?;
    let logs = folder
        .parent()
        .and_then(Path::parent)
        .ok_or("path")?
        .join("logs");
    check(&logs)?;
    // Only inspect the start of a log created with this process. No log contents
    // or launch parameters are retained, emitted or sent to the webview.
    for entry in fs::read_dir(logs)
        .map_err(|_| "access")?
        .take(1500)
        .flatten()
    {
        let name = entry.file_name();
        let name = name.to_string_lossy();
        if !name.contains("_Player_") || !name.ends_with(".log") {
            continue;
        }
        let Ok(m) = entry.metadata() else { continue };
        let Ok(created) = m.created() else { continue };
        if !m.is_file()
            || created
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs()
                .abs_diff(start)
                > 10
        {
            continue;
        }
        if check(&entry.path()).is_err() {
            continue;
        }
        let mut prefix = vec![];
        if let Ok(f) = fs::File::open(entry.path())
            && f.take(64 * 1024).read_to_end(&mut prefix).is_ok()
            && confirms_config(&prefix, &settings)
        {
            return Ok(true);
        }
    }
    Ok(false)
}
#[cfg(windows)]
fn has_player_window(pid: u32) -> bool {
    use windows::{
        Win32::{
            Foundation::{HWND, LPARAM},
            UI::WindowsAndMessaging::{
                EnumWindows, GetWindowTextLengthW, GetWindowThreadProcessId, IsWindowVisible,
            },
        },
        core::BOOL,
    };
    struct Search {
        pid: u32,
        found: bool,
    }
    unsafe extern "system" fn visit(hwnd: HWND, data: LPARAM) -> BOOL {
        // EnumWindows calls this synchronously with the live Search passed below.
        let search = unsafe { &mut *(data.0 as *mut Search) };
        let mut owner = 0;
        unsafe {
            GetWindowThreadProcessId(hwnd, Some(&mut owner));
            if owner == search.pid
                && IsWindowVisible(hwnd).as_bool()
                && GetWindowTextLengthW(hwnd) > 0
            {
                search.found = true;
                return BOOL(0);
            }
        }
        BOOL(1)
    }
    let mut search = Search { pid, found: false };
    // Fail closed if enumeration fails. Minimized windows retain WS_VISIBLE.
    let result = unsafe { EnumWindows(Some(visit), LPARAM((&mut search as *mut Search) as isize)) };
    search.found || result.is_err()
}

#[cfg(windows)]
impl GameAdapter for RobloxAdapter {
    fn discover(&self) -> Installation {
        let handler = registered_player();
        let mut list = vec![];
        for env in ["LOCALAPPDATA", "ProgramFiles(x86)", "ProgramFiles"] {
            if let Some(root) = std::env::var_os(env) {
                list.extend(scan(&Path::new(&root).join("Roblox/Versions")))
            }
        }
        let installed = !list.is_empty();
        let selected = list.iter().position(|t| {
            let Some(dir) = t.path.parent().and_then(Path::parent) else {
                return false;
            };
            handler
                .as_ref()
                .is_some_and(|x| same_exe(&dir.join("RobloxPlayerBeta.exe"), x))
        });
        if let Some(i) = selected {
            list.swap(0, i)
        }
        let protocol = selected.is_some();
        let versions = list.iter().map(|t| t.version.clone()).collect();
        let target = list.into_iter().next().filter(|_| protocol);
        let config = target.as_ref().map(|t| {
            config::inspect(&t.path).unwrap_or_else(|e| Config {
                status: e,
                ..Default::default()
            })
        });
        let writable = config.as_ref().is_some_and(|c| !c.revision.is_empty());
        Installation {
            name: "Roblox",
            versions,
            status: if !installed {
                "missing"
            } else if !protocol {
                "protocol"
            } else {
                "ready"
            },
            protocol,
            launch: installed && protocol,
            links: installed && protocol,
            writable,
            config,
            target,
        }
    }
    fn loaded(&self, p: &Process, revision: &str) -> bool {
        p.exe()
            .is_some_and(|exe| settings_observed(exe, p.start_time(), revision).unwrap_or(false))
    }
    fn matches(&self, p: &Process) -> bool {
        p.name().eq_ignore_ascii_case("RobloxPlayerBeta.exe") && has_player_window(p.pid().as_u32())
    }
    fn launch(&self, link: &str) -> Result<()> {
        if !self.discover().launch {
            return Err("missing");
        }
        if link.trim().is_empty() {
            open("roblox:")
        } else {
            open(&format!("roblox://placeId={}", place(link)?))
        }
    }
    fn help(&self) -> Result<()> {
        open("https://www.roblox.com/download")
    }
}
#[cfg(any(target_os = "linux", test))]
fn sober_installation(
    mut probe: impl FnMut(&str) -> std::io::Result<Option<String>>,
) -> Installation {
    let mut game = Installation {
        name: "Roblox · Sober",
        status: "missing",
        ..Default::default()
    };
    for scope in ["--user", "--system"] {
        match probe(scope) {
            Ok(Some(version)) => {
                game.launch = true;
                game.status = "experimental";
                let version = version.trim();
                if !version.is_empty() {
                    game.versions.push(version.chars().take(80).collect())
                }
                break;
            }
            Ok(None) => continue,
            Err(error) => {
                game.status = if error.kind() == std::io::ErrorKind::NotFound {
                    "flatpak"
                } else {
                    "access"
                };
                break;
            }
        }
    }
    game
}

#[cfg(test)]
#[test]
fn sober_scopes_and_missing_runtime() {
    let game = sober_installation(|scope| Ok((scope == "--system").then(|| "1.2\n".into())));
    assert!(game.launch && !game.writable && !game.links);
    assert_eq!(game.versions, ["1.2"]);
    assert_eq!(sober_installation(|_| Ok(None)).status, "missing");
    assert_eq!(
        sober_installation(|_| Err(std::io::ErrorKind::NotFound.into())).status,
        "flatpak"
    );
}

#[cfg(target_os = "linux")]
pub fn install_sober_flatpak() -> Result<()> {
    if std::env::var_os("NEXSTRAP_SKIP_SOBER_INSTALL").is_some() {
        return Err("unsupported");
    }
    let game = RobloxAdapter.discover();
    if game.launch {
        return Ok(());
    }
    if game.status != "missing" {
        return Err(game.status);
    }
    let status = std::process::Command::new("/usr/bin/flatpak")
        .args([
            "install",
            "--user",
            "--noninteractive",
            "--from",
            "https://dl.flathub.org/repo/appstream/org.vinegarhq.Sober.flatpakref",
        ])
        .env_remove("LD_LIBRARY_PATH")
        .status()
        .map_err(|_| "sober_install")?;
    if status.success() && RobloxAdapter.discover().launch {
        Ok(())
    } else {
        Err("sober_install")
    }
}

#[cfg(target_os = "linux")]
impl GameAdapter for RobloxAdapter {
    fn discover(&self) -> Installation {
        sober_installation(|scope| {
            let result = std::process::Command::new("/usr/bin/flatpak")
                .args(["info", scope, "--show-commit", "org.vinegarhq.Sober"])
                .env_remove("LD_LIBRARY_PATH")
                .output()?;
            Ok(result.status.success().then(|| {
                format!(
                    "commit {:.12}",
                    String::from_utf8_lossy(&result.stdout).trim()
                )
            }))
        })
    }
    fn matches(&self, p: &Process) -> bool {
        p.name().eq_ignore_ascii_case("sober")
    }
    fn launch(&self, link: &str) -> Result<()> {
        if !link.is_empty() || !self.discover().launch {
            return Err("unsupported");
        }
        spawn("/usr/bin/flatpak", &["run", "org.vinegarhq.Sober"])
    }
    fn help(&self) -> Result<()> {
        spawn("/usr/bin/xdg-open", &["https://sober.vinegarhq.org/"])
    }
}
#[cfg(target_os = "linux")]
fn spawn(cmd: &str, args: &[&str]) -> Result<()> {
    let mut child = std::process::Command::new(cmd)
        .args(args)
        .env_remove("LD_LIBRARY_PATH")
        .spawn()
        .map_err(|_| "launch")?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn links() {
        for value in [
            "23",
            "https://www.roblox.com/games/23/Hi",
            "roblox://placeId=23",
        ] {
            assert_eq!(place(value), Ok(23))
        }
        for value in [
            "0",
            "-3",
            "1&token=x",
            "2;cmd",
            "https://roblox.com.evil/games/23",
            "https://roblox.com/games/23?token=1",
            "roblox-player:1",
            "https://roblox.com/games/../32",
        ] {
            assert!(place(value).is_err())
        }
    }
    #[test]
    fn local_log_match() {
        let expected = serde_json::json!({"FIntDebugForceMSAASamples":1});
        let raw=b"[FLog:Output] LoadClientSettingsFromLocal: \"{\r\n  \"FIntDebugForceMSAASamples\": 1\r\n}\"\n";
        assert!(confirms_config(raw, &expected));
        assert!(!confirms_config(raw, &serde_json::json!({})));
        assert!(!confirms_config(&raw[..40], &expected));
    }
    #[test]
    fn protocol_target() {
        #[cfg(windows)]
        assert!(same_exe(
            Path::new(r"C:\Roblox/Versions\A"),
            Path::new(r"c:\roblox\Versions\a")
        ));
        let player = r"C:\Roblox\Versions\version-1111111111111111\RobloxPlayerBeta.exe";
        assert_eq!(handler_exe(&format!("\"{player}\" %1")), Some(player));
        for s in [
            r#""C:\Bloxstrap.exe" "%1""#,
            r#""C:\RobloxPlayerBeta.exe" %1 & run"#,
            "cmd /c %1",
        ] {
            assert!(handler_exe(s).is_none())
        }
    }
    #[test]
    fn versions() {
        let tmp = tempfile::tempdir().unwrap();
        assert!(scan(tmp.path()).is_empty());
        for (v, m) in [
            ("version-1111111111111111", "MZ"),
            ("version-2222222222222222", "MZ"),
            ("version-3333333333333333", "bad"),
            ("bad", "MZ"),
        ] {
            let dir = tmp.path().join(v);
            std::fs::create_dir(&dir).unwrap();
            std::fs::write(dir.join("RobloxPlayerBeta.exe"), m).unwrap();
        }
        assert_eq!(scan(tmp.path()).len(), 2)
    }
}
