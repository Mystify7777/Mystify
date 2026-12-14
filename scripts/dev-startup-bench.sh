#!/usr/bin/env bash
# Repeatable dev cold-start benchmark for the root route.
#
# Each run deletes .next, starts `next dev`, waits for "Ready", requests "/"
# once, and prints the three numbers Next.js reports:
#   ready       server readiness
#   compile     first compilation of "/" (and its module count)
#   first GET   first response for "/" (includes the compile)
#
# Usage: scripts/dev-startup-bench.sh [runs=3] [port=3114]
# Results depend on the machine; compare runs from the same machine only.
set -u
cd "$(dirname "$0")/.."
RUNS=${1:-3}
PORT=${2:-3114}
LOG=$(mktemp)
trap 'pkill -f "next dev -p $PORT" 2>/dev/null; rm -f "$LOG"' EXIT

for i in $(seq 1 "$RUNS"); do
  pkill -f "next dev -p $PORT" 2>/dev/null
  rm -rf .next
  : >"$LOG"
  NEXT_TELEMETRY_DISABLED=1 npx next dev -p "$PORT" >"$LOG" 2>&1 &
  for _ in $(seq 1 240); do grep -q "Ready in" "$LOG" && break; sleep 0.5; done
  curl -s -o /dev/null "http://localhost:$PORT/"
  sleep 1
  echo "run $i | $(grep -o 'Ready in [0-9.]*m\?s' "$LOG" | head -1)" \
    "| $(grep -o 'Compiled / in [0-9.]*m\?s ([0-9]* modules)' "$LOG" | head -1)" \
    "| $(grep -o 'GET / 200 in [0-9.]*m\?s' "$LOG" | head -1)"
  pkill -f "next dev -p $PORT" 2>/dev/null
  sleep 1
done
