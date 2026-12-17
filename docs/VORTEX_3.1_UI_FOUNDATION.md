# VORTEX 3.1 UI Foundation

This document describes the first additive UI component expansion. It is not a claim that every planned VORTEX 3.1 feature is implemented.

## Supported app/view components in this branch

Inside an `app "Name" { view Screen { ... } }` block:

| Component | Arguments | Runtime behavior |
|---|---:|---|
| `heading("...")` | 1 | Creates an h2 |
| `text("...")` | 1 | Creates a paragraph |
| `button("...")` | 1 | Creates a button and dispatches `vortex:action` |
| `divider()` | 0 | Creates a horizontal rule |
| `card("...")` | 1 | Creates a section with class `vortex-card` |
| `badge("...")` | 1 | Creates a span with class `vortex-badge` |
| `code("...")` | 1 | Creates a preformatted text block |
| `input("...")` | 1 | Creates a text input; the argument is its placeholder |
| `image("...")` | 1 | Creates a lazy-loaded image for relative or HTTP(S) paths |
| `list("one\\ntwo")` | 1 | Creates a list, splitting entries on newlines |

All displayed text is assigned using DOM `textContent`, not interpreted as HTML. Image paths are restricted to relative paths and HTTP(S) URLs by the current runtime.

## Example

```vortex
app "ProjectDesk" {
  view Home {
    heading("Project Desk")
    card("Your workspace")
    badge("READY")
    input("Search projects")
    list("Compiler\\nRuntime\\nDocumentation")
    button("Open project")
  }
}
```

## Compatibility

- Existing language statements, lexer behavior, diagnostics, and legacy runtime prelude remain unchanged.
- UI additions are additive and only affect programs that declare an `app`.
- This is a first UI foundation, not yet a full component tree: nested child blocks, reactive state bindings, stylesheets, forms, and routing require separate grammar/AST/runtime work.
- Run the complete test suite before merging. Do not claim test success until CI reports a passing result.

## AI generation guidance

When asking an AI assistant to generate VORTEX code, specify:
1. Target the VORTEX 3.1 UI component set documented here.
2. Use only components and syntax listed in the language specification.
3. Output complete source files with `.vweb` extensions.
4. Do not substitute HTML, React, Vue, or JavaScript for VORTEX source.
5. If a requested capability is not in the specification, state that it is unsupported instead of inventing syntax.
