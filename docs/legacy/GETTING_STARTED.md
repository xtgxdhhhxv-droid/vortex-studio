# Getting Started

## Install

Install Python 3.10+. Open a terminal in the extracted Vortex project directory.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -e .
```

On Windows PowerShell, activate with:

```powershell
.venv\\Scripts\\Activate.ps1
```

If PowerShell blocks activation, use Command Prompt:

```bat
.venv\\Scripts\\activate.bat
```

## Check, build and run

```bash
vortex check examples/hello.vweb
vortex build examples/hello.vweb -o hello.js
vortex run examples/hello.vweb
```

`check` validates tokenization and syntax. `build` writes generated JavaScript. `run` requires Node.js 18+.

## Termux

```bash
pkg update
pkg install python nodejs
cd ~/storage/downloads/Vortex-Language-1.0.0
python -m venv .venv
source .venv/bin/activate
pip install -e .
vortex check examples/hello.vweb
vortex run examples/hello.vweb
```

If the project is elsewhere, change `cd` to the actual extracted folder path.
