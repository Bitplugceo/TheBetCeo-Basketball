#!/usr/bin/env bash
# One look at the lines between two hourly runs (tools/every-ten.mjs starts it every ten minutes). It lists the games whose line moved, predicts only what is due, and puts it into the app.
# The day's allowance is read anew each time, so these looks never take what the app needs.
set -u
timeout 240 node tools/ready-job.mjs --write || { echo "::warning::the list of games whose line moved was not renewed"; exit 1; }
O="$(mktemp)"; GITHUB_OUTPUT="$O" python3 tools/cf-usage.py --guard 95000 || echo "usage check failed: the job's own daily allowance applies"
if grep -q '^over=1' "$O"; then echo "the day's allowance is used up: only looked"; exit 0; fi
BB_CF_LEFT="$(sed -n 's/^left=//p' "$O")" BB_SHADOW_TIMEOUT_MIN=8 BB_WORKER_RUN_CAP=2000 BB_SHADOW_OUT=again-status.json node tools/shadow-slate-job.js; C=$?
timeout 240 node tools/ready-job.mjs --write --status=again-status.json || C=1
exit $C
