#!/usr/bin/env bash
set -euo pipefail
export GDK_BACKEND=x11
export NEXSTRAP_SKIP_SOBER_INSTALL=1
export LIBGL_ALWAYS_SOFTWARE=1
export XDG_DATA_HOME
XDG_DATA_HOME=$(mktemp -d)
"$1" &
launcher=$!
trap 'kill "$launcher" 2>/dev/null || true' EXIT
for attempt in {1..40}; do
  kill -0 "$launcher"
  if xdotool search --onlyvisible --pid "$launcher" --name '^Nexstrap$' >/dev/null; then
    sleep 2
    kill -0 "$launcher"
    exit 0
  fi
  sleep 1
done
echo "Nexstrap window did not appear" >&2
exit 1
