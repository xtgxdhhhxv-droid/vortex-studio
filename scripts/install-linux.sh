#!/usr/bin/env bash
set -euo pipefail
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Install Node.js 22 LTS and npm first: https://nodejs.org/'
  exit 1
fi
npm install -g git+https://github.com/xtgxdhhhxv-droid/vortex-studio.git
printf '\nVORTEX CLI installed. Try: vortex --version\n'
