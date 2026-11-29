#!/usr/bin/env bash
# Stops what start-stack.sh started.
state="$(cd "$(dirname "$0")/.." && pwd)/.stack"
for name in api app; do
  if [ -f "$state/$name.pid" ]; then
    kill "$(cat "$state/$name.pid")" 2>/dev/null || true
    rm -f "$state/$name.pid"
  fi
done
