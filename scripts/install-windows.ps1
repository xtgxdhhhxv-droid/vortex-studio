$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Host 'Install Node.js 22 LTS from https://nodejs.org/ and reopen PowerShell.' -ForegroundColor Yellow
  exit 1
}
npm install -g git+https://github.com/xtgxdhhhxv-droid/vortex-studio.git
if ($LASTEXITCODE -ne 0) { throw 'VORTEX CLI installation failed.' }
Write-Host 'VORTEX CLI installed. Try: vortex --version' -ForegroundColor Green
