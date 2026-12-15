# Compatibility and Support Matrix

| Component | 1.0.0 status | Notes |
|---|---|---|
| Python 3.10+ | Required | Hosts the compiler and CLI |
| Node.js 18+ | Optional | Required only for `vortex run` |
| JavaScript output | Supported | Only compiler backend |
| Browser HTML insertion | Basic | Via `html` and `view`; raw HTML |
| VS Code syntax grammar | Included | Grammar and snippets only; not a full language server |
| Windows | Expected | Python and Node.js required for run |
| Linux | Expected | Python and Node.js required for run |
| macOS | Expected | Python and Node.js required for run |
| Android / Termux | Expected | Python and Node.js packages required |
| JetBrains / Vim / Sublime | Not yet integrated | Future editor adapters |
| WebAssembly / native | Not supported | Future research |
| Translation from other languages | Not supported | No Python/Java/C++ source translator |

"Expected" means the project uses portable Python and JavaScript tooling; it is not a claim that every operating-system version has been tested. Release maintainers should run CI on each supported platform before making platform support guarantees.
