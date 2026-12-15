# Vortex Quick Reference

## File
Use `.vweb` for Vortex source files.

## Keywords
`fn` function · `let` mutable variable · `const` constant-intent binding ·
`return` function result · `if` conditional · `else` alternate branch ·
`while` loop · `true` / `false` booleans · `null` null value · `view` HTML block.

## Built-ins
| Built-in | Purpose | Example |
|---|---|---|
| `print` | Write values to console | `print("Hi", count);` |
| `html` | Insert raw HTML in browser / print in Node | `html("<p>Hi</p>");` |

## Operators
| Group | Operators |
|---|---|
| Logical OR | `||` |
| Logical AND | `&&` |
| Equality | `==`, `!=` |
| Comparison | `<`, `>`, `<=`, `>=` |
| Addition | `+`, `-` |
| Multiplication | `*`, `/`, `%` |
| Unary | `!`, `-` |
| Assignment statement | `=` |

## CLI
- `vortex --version` — print compiler version.
- `vortex check FILE.vweb` — parse and validate syntax.
- `vortex build FILE.vweb` — emit `FILE.js`.
- `vortex build FILE.vweb -o out.js` — choose output path.
- `vortex run FILE.vweb` — compile and execute with Node.js.

## Example
```vortex
fn main() {
    let count = 1;
    count = count + 1;
    if (count == 2) {
        print("two");
    }
    view """<h1>Vortex</h1>""";
}
```
