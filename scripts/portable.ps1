# Source this script only for the existing isolated Windows toolchain.
$root = Split-Path -Parent $PSScriptRoot
$localDir = Join-Path $root '.local'
if (!(Test-Path "$localDir\mingw64\bin\gcc.exe") -or !(Test-Path "$localDir\rustup\settings.toml")) {
    throw 'Portable tools not present. Use the standard Tauri prerequisites.'
}
$env:RUSTUP_HOME = Join-Path $localDir 'rustup'
$env:CARGO_HOME = Join-Path $localDir 'cargo'
$env:Path = "$localDir\mingw64\bin;$env:Path"
$env:CARGO_BUILD_JOBS = '4'
