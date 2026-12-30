#!/usr/bin/env bash
set -euo pipefail
source /etc/os-release
[[ "$ID" == ubuntu && "$VERSION_ID" == 24.04 ]]
if [[ ${1:-} != --user-only ]]; then
sudo apt-get update
sudo apt-get install -y build-essential curl ca-certificates pkg-config libssl-dev \
  libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf \
  xvfb xauth xdotool dbus-x11 flatpak libfuse2t64 xz-utils
fi
if [[ ${1:-} == --deps-only ]]; then exit 0; fi
if ! command -v rustup >/dev/null; then
  curl --proto '=https' --tlsv1.2 -fsSL https://sh.rustup.rs | sh -s -- -y --profile minimal --no-modify-path
fi
export PATH="$HOME/.cargo/bin:$PATH"
rustup toolchain install stable --profile minimal
if ! node -e 'process.exit(+process.versions.node.split(".")[0] < 24)' 2>/dev/null; then
  temp=$(mktemp -d)
  (
    cd "$temp"
    base=https://nodejs.org/dist/latest-v24.x
    curl -fsSLO "$base/SHASUMS256.txt"
    archive=$(awk '/ linux-x64.tar.xz$|node-v[0-9.]+-linux-x64.tar.xz$/ {print $2}' SHASUMS256.txt)
    [[ "$archive" =~ ^node-v24\.[0-9]+\.[0-9]+-linux-x64\.tar\.xz$ ]]
    curl -fsSLO "$base/$archive"
    grep -F "  $archive" SHASUMS256.txt | sha256sum -c -
    mkdir -p "$HOME/.local/nexstrap-node"
    tar xf "$archive" --strip-components=1 -C "$HOME/.local/nexstrap-node"
  )
  rm -rf -- "$temp"
fi
flatpak remote-add --user --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
flatpak install --user --noninteractive -y flathub org.vinegarhq.Sober
