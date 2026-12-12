#!/bin/sh
set -eu
cd "$(git rev-parse --show-toplevel)"
current=$(git config --get core.hooksPath || true)
if [ "$current" = .githooks ]; then exit 0; fi

# core.hooksPath replaces the entire directory, including unrelated hooks.
for hook in "$(git rev-parse --git-path hooks)"/*; do
  case "$hook" in *.sample) continue ;; esac
  if [ -f "$hook" ] && [ -x "$hook" ]; then current=$hook; break; fi
done
if [ -n "$current" ]; then
  echo 'Existing Git hooks detected. Chain .githooks/pre-push from your hook manager instead.' >&2
  exit 1
fi
git config --local core.hooksPath .githooks
