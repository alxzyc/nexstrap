# Run from the Windows checkout after enabling WSL 2 and restarting Windows.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$distro = 'Nexstrap-Ubuntu-24.04'
$image = Join-Path $root '.local/ubuntu-24.04.tar.gz'
$vm = Join-Path $env:LOCALAPPDATA 'NexstrapWSL/Ubuntu-24.04'
$archive = Join-Path $root '.local/nexstrap-linux-source.tar.gz'
New-Item -ItemType Directory -Force (Split-Path $archive) | Out-Null
if (!(Test-Path -LiteralPath "$vm/ext4.vhdx")) {
    if (!(Test-Path -LiteralPath $image)) {
        Invoke-WebRequest 'https://cloud-images.ubuntu.com/wsl/releases/24.04/current/ubuntu-noble-wsl-amd64-24.04lts.rootfs.tar.gz' -OutFile $image
    }
    if ((Get-FileHash $image).Hash -ne '2a790896740b14d637dbdc583cce1ba081ac53b9e9cdb46dc09a2f73abbd9934') {
        throw 'Unexpected Ubuntu image. Check the Canonical SHA256SUMS first.'
    }
    New-Item -ItemType Directory -Force $vm | Out-Null
    wsl.exe --import $distro $vm $image --version 2
    if ($LASTEXITCODE) { throw 'WSL import failed' }
}
tar.exe -czf $archive --exclude=src-tauri/target --exclude=src-tauri/gen src src-tauri scripts package.json package-lock.json vite.config.ts tsconfig.json index.html eslint.config.js
if ($LASTEXITCODE) { throw 'Could not archive sources' }
$linuxRoot = wsl.exe -d $distro -- wslpath -a $root
if ($LASTEXITCODE) { throw 'WSL path conversion failed' }
$setup = @'
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y sudo
bash "$1/scripts/linux-setup.sh" --deps-only
id -u nexstrap >/dev/null 2>&1 || useradd -m -s /bin/bash nexstrap
'@
wsl.exe -d $distro -u root -- bash -c ($setup.Replace("`r",'')) bash $linuxRoot
if ($LASTEXITCODE) { throw 'Ubuntu setup failed' }
$build = @'
set -euo pipefail
umask 022
work=$(mktemp -d "$HOME/nexstrap.XXXXXXXX")
cd "$work"
tar xzf "$1/.local/nexstrap-linux-source.tar.gz"
export CARGO_BUILD_JOBS=2
bash scripts/linux-setup.sh --user-only
mkdir -p "$HOME/build-cache"
ln -s "$HOME/build-cache" src-tauri/target
bash scripts/linux-release.sh
mkdir -p "$1/artifacts"
cp -r artifacts/. "$1/artifacts/"
'@
wsl.exe -d $distro -u nexstrap -- bash -c ($build.Replace("`r",'')) bash $linuxRoot
if ($LASTEXITCODE) { throw 'Ubuntu build failed' }
