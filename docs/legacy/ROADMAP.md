# Vortex public roadmap

Vortex is an independent, experimental web language. A global ecosystem requires predictable language semantics, compatibility guarantees, security practices, transparent releases, and community governance.

## Delivered development milestones
- 1.0.x: lexer, parser, JavaScript output, CLI and initial editor assets.
- 1.1.x: optional primitive annotations, conservative type checks and loop controls.
- 1.2.0-dev: local source modules, cycle detection, project manifests, local dependency validation and lockfiles.

## Next engineering milestones
1. Complete semantic analysis: scopes, duplicate declarations, immutable `const`, function signatures and control-flow validation.
2. Define stable language specification and compatibility test suite.
3. Build a real Language Server Protocol implementation for diagnostics, completion, hover and go-to-definition.
4. Add formatter, source maps and debugger integration.
5. Design a secure public package registry with immutable versions, checksums, signatures, maintainer ownership and malware reporting.
6. Implement browser-targeted runtime improvements and evaluate WebAssembly/native backend feasibility.
7. Add CI on supported Python/Node versions and Windows, Linux and macOS.
8. Publish signed releases, security policy, contribution guide and transparent changelog.

## Release policy
Development versions may change syntax. Do not label a release stable until the specification, tests, platform matrix, package integrity process and upgrade policy are in place.
