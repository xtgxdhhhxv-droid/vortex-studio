# Frequently Asked Questions

**Is Vortex a native machine-code language?**  
No. The 1.0.0 foundation compiler generates JavaScript.

**Can Vortex translate every Python, Java, C or PHP project?**  
No. It compiles Vortex source only. Translating another language requires a dedicated parser, semantic model and compatibility layer for that language.

**Does `.vweb` work in every editor automatically?**  
No. Editors need a Vortex language extension or language-server integration. This archive includes starter VS Code syntax grammar and snippets, not a complete extension package or full LSP implementation.

**Can I use it for production websites?**  
This foundation release is experimental. It lacks a mature runtime, dependency security model, server framework, static type checker and production-grade diagnostics.

**Is HTML automatically safe?**  
No. `view` and `html` output raw markup. Sanitize untrusted values before inserting them into HTML.

**How can I help?**  
Read CONTRIBUTING.md, run the tests, report reproducible bugs, and propose specification changes before adding syntax.
