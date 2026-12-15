# Phase 1 audit: existing Vortex projects

Inspected: `Vortex-Language-1.0.0.zip` and `Vortex-Language-1.2.0-Stage3-Development.zip`
(the second supersedes the first; its internal folder is still named 1.0.0 and its
`pyproject.toml` says `1.2.0.dev0`). Everything below was verified by running the code.

## What works (Python reference, 22/22 existing tests pass)

| Area | Status | Notes |
|---|---|---|
| Lexer | works | `//` and `#` comments, `'`/`"`/triple-quoted strings, escapes, numbers |
| Parser | works | `fn`, `let`, `const`, `if/else`, `while`, `for`, `break`, `continue`, `return`, `view "..."`, `import`, `export`, assignment, calls, binary/unary operators |
| Optional semicolons | works | `let a = 1\nprint(a)` compiles |
| JavaScript backend | works | Output runs under Node; `view`/`html` insert HTML in a browser, print under Node |
| Type annotations | partial | `Number String Boolean Null Any`; conservative checks |
| Modules | works | Relative imports, implicit `.vweb`, cycle detection, single-file bundle |
| Packages | partial | `init`, `add --path`, `install`, `list`: local paths + lockfile only; no registry |
| CLI | works | `--version`, `check`, `build`, `run`, plus the package commands |

## What does not match the Master Prompt

| Prompt example | Reality |
|---|---|
| `app "BookStore"` | Not in the language. `check` accepts it (parses as two expression statements); `run` then crashes with `ReferenceError: app is not defined` |
| `view Home { heading(...) ... }` | Not in the language. `view` takes only a string literal |
| `heading()`, `text()`, `button()` | Do not exist. The only builtins are `print` and `html` |

These are the *intended direction*, not implemented features. Adding them is a language-design
decision (Phase 2), deliberately not made silently here.

## Gaps found in the Python reference

1. No name resolution: `print(undefinedVar)` compiles; fails only at runtime.
2. `const` reassignment not rejected.
3. No `else if` (`else` must be followed by `{`).
4. No arrays, objects, member access (`a.length`), or function values/closures. `[` `]` `.` tokenize but the parser ignores them.
5. First-error-only diagnostics, and AST nodes carry no source positions: not enough for an editor.
6. `vortex check` type-checks only the entry file; imported modules are only parsed.
7. `Any` is broken: `let x: Any = 5` is rejected.
8. Expression statements, call arguments and for-loop updates are not type-checked.
9. A user-defined `print`/`html` is silently ignored (calls are always rewritten to the builtin).
10. Python-only: running the compiler in a browser would need Pyodide. Not viable as the shared compiler for web + desktop + mobile.

## Architecture decision (milestone 1)

The prompt requires web and desktop to share one compiler and names a TypeScript/Vite stack.
So the compiler core is now **TypeScript** (`core/`), written against a `ProjectHost`
interface instead of `fs`, so it runs unchanged in Node, a browser, a Tauri webview or a
Capacitor app. The Python implementation is kept in `reference/python/` as the **conformance
oracle**: for every valid program the TS compiler must emit byte-identical JavaScript.


## Phase 2 update — Vortex 1.3.0 experimental

The TypeScript compiler now implements the initial `app` / `view` language extension described in `VORTEX_LANGUAGE_1_3.md`. The first supported UI components are `heading(text)`, `text(value)`, `button(label)`, and `divider()`. The runtime creates view navigation and renders text with DOM `textContent`; button clicks dispatch a `vortex:action` custom event. The browser workbench in `studio/` provides a Monaco editor (CDN, with a plain-text fallback), compiler diagnostics, generated-JavaScript build, and sandboxed preview.

Verification performed for this milestone:

- TypeScript project and browser-safe core compile successfully.
- 53 automated tests pass, including the existing Python/TypeScript byte-for-byte conformance tests and new app syntax tests.
- `vortex --version`, `vortex check samples/bookstore.vweb`, `vortex run samples/bookstore.vweb`, and `vortex build samples/bookstore.vweb` were exercised successfully.
- The app syntax is TypeScript-core-only at this stage; the Python reference compiler remains unchanged.

Still not a full IDE or production language release: no state system, source-level event handlers, forms, CSS/component properties, full file explorer, formatter, LSP, debugger, Academy, package registry, or platform installers. Browser editor preview was code-reviewed and compiler-tested; a full interactive browser QA pass has not been performed in this environment.
