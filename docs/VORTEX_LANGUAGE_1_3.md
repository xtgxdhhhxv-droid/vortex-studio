# Vortex language — 1.3 experimental UI syntax

This document describes the UI syntax implemented in this milestone. It is an additive extension to the existing 1.2 compiler language; the legacy `view "<html>"` statement remains supported.

## Application declaration

```vortex
app "BookStore" {
  view Home {
    heading("Vortex Book Store")
    text("Discover your next book")
    button("Explore Books")
    divider()
  }

  view About {
    heading("About Vortex")
    text("A small app written in Vortex.")
  }
}
```

- `app` is followed by a quoted application name and a block.
- An app must contain at least one `view`; view names must be unique within that app.
- A view has an identifier and a block of UI component calls.
- Component arguments are ordinary Vortex expressions and are evaluated when the app is mounted.

## Components implemented

| Component | Arguments | Browser output |
|---|---|---|
| `heading(text)` | one expression | `h2` heading |
| `text(value)` | one expression | paragraph |
| `button(label)` | one expression | button; dispatches `vortex:action` on the app root when clicked |
| `divider()` | none | horizontal rule |

The compiler validates component argument counts (`heading`, `text`, and `button` require one argument; `divider` requires none). The app name is rendered as the page's `h1`. When multiple views exist, the runtime creates navigation buttons using each view name. This is an initial UI runtime, not a complete component framework: styling, state, event handlers in source syntax, forms, routing, and accessibility APIs remain future work.

## Runtime and security notes

- UI text is assigned through `textContent`, not interpolated as HTML.
- The legacy `html(...)` and `view "..."` APIs still insert raw HTML. Only use trusted markup with those APIs.
- In Node, an app declaration prints a compact app description because there is no browser DOM.

## Compatibility

The new syntax is additive. Existing functions, variables, control flow, imports, and legacy HTML views continue to use the existing compiler pipeline. The TypeScript compiler is the active implementation for this extension; the Python reference compiler has not been updated to understand `app` declarations.
