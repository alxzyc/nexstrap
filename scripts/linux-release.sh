#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/nexstrap-node/bin:$HOME/.cargo/bin:$PATH"
cd "$(dirname "$0")/.."
test "$(uname -sm)" = "Linux x86_64"
version=$(node -p "require('./package.json').version")
out="$PWD/artifacts/$version/linux-x64"
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
mkdir -p "$out"
npm ci
npm test
npm run build
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run tauri -- build --ci --bundles deb,appimage -- --locked
bundle=src-tauri/target/release/bundle
deb=("$bundle"/deb/*_"$version"_amd64.deb)
image=("$bundle"/appimage/*_"$version"_amd64.AppImage)
test -s "${deb[0]}"
test -s "${image[0]}"
dpkg-deb -x "${deb[0]}" "$stage/deb"
xvfb-run -a dbus-run-session -- bash scripts/linux-smoke.sh "$stage/deb/usr/bin/nexstrap"
cp "${image[0]}" "$stage/appimage"
(cd "$stage" && ./appimage --appimage-extract >/dev/null)
xvfb-run -a dbus-run-session -- bash scripts/linux-smoke.sh "$stage/squashfs-root/AppRun"
cp "${deb[0]}" "${image[0]}" "$out/"
(cd "$out" && sha256sum ./*.deb ./*.AppImage > SHA256SUMS)
flatpak info org.vinegarhq.Sober --show-version
cargo run --locked --manifest-path src-tauri/Cargo.toml --example player_probe | grep '^status=experimental '
