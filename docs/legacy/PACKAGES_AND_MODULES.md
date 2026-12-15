# Vortex Modules and Packages — 1.2.0-dev

## Local modules

A source file can import another `.vweb` file by a relative path:

```vortex
import "../lib/greetings.vweb";

fn main() {
    print(greet("World"));
}
```

Imported source is resolved relative to the importing file and bundled before the entry file. Duplicate imports are included once. Circular imports are rejected with a readable error.

Use `export` before a function or variable declaration to mark the public API in source:

```vortex
export fn greet(name: String): String {
    return "Hello, " + name;
}
```

In this early bundled backend, `export` is a visibility/documentation marker; it does not yet produce separate JavaScript ES modules.

## Package projects

Create a project:

```bash
vortex init my-site --directory my-site
```

A `vortex.json` manifest is created with `name`, `version`, `main`, and `dependencies`.

Add a local package:

```bash
vortex add shared-ui --path ../shared-ui
vortex install
vortex list
```

This milestone intentionally supports local path dependencies only. `vortex install` validates dependency manifests and writes `vortex-lock.json`. It does not download packages, execute install scripts, or run package code.

## Security model

- Package installation never executes package lifecycle scripts.
- Dependencies are resolved from explicit local paths.
- Review third-party source before adding it to a project.
- Registry downloads, signature verification, integrity hashes, namespace ownership, and dependency sandboxing are future work.


## Example project layout

```text
my-site/
  vortex.json
  src/main.vweb
  lib/greetings.vweb
```

The `main` field is metadata for project tooling in this milestone. Run a source file directly with `vortex run src/main.vweb`.
