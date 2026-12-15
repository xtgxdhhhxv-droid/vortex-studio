# VORTEX 3.0 Alpha — Engineering Notes

This alpha adds a first editor-intelligence milestone while preserving the existing VORTEX 1.3-compatible compiler pipeline.

## Included

- `core/vortex-language-service`: completion candidates generated from the real VORTEX lexer, with keyword, component, function, variable and view symbols.
- Monaco IntelliSense: completion suggestions are filtered by the current identifier prefix and include symbols declared in the current source file.
- Live diagnostics: the Studio schedules compiler-backed diagnostics while editing and publishes them as Monaco markers.
- Browser Playground: a single-file page compiles source with `compileSource` and runs the generated JavaScript in a sandboxed preview frame.
- CLI version reports `3.0.0-alpha.1`.

## Current limitations

- Completion symbol collection is file-local and lexical; full scope-aware symbol resolution and imported-module completion are future work.
- The Playground currently accepts one source file and does not persist projects.
- The compiler still emits JavaScript; the compiler is not self-hosted.
- No Google/GitHub OAuth or cloud synchronization is included in this alpha.

## Verify

```bash
npm install
npm run build
npm test
npm run studio
```

Then open `/studio/` and select **Playground** from the site navigation. In the IDE, type a prefix such as `a`, `vi`, or a declared function prefix to see language-service completions.
