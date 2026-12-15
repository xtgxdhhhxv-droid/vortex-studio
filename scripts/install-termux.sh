#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
if ! command -v pkg >/dev/null 2>&1; then echo 'This script is for Termux on Android.'; exit 1; fi
pkg update -y
pkg install nodejs git -y
npm install -g git+https://github.com/xtgxdhhhxv-droid/vortex-studio.git
printf '\nVORTEX CLI installed. Try: vortex --version\n'
printf 'Download the source ZIP and run npm install && npm run studio to use the browser Studio locally.\n'
