# Vortex Stage 2

This development release adds:

- Optional annotations on variables: `let count: Number = 0;`
- Optional parameter and return annotations: `fn greet(name: String): String { ... }`
- A conservative static checker for explicit annotations.
- C-style `for` loops, plus `break` and `continue`.
- Existing `if`, `else`, `while`, functions, expressions, and HTML `view` remain supported.

Built-in annotation names currently recognized: `Number`, `String`, `Boolean`, `Null`, and `Any`.

## Example

```vortex
fn greet(name: String): String {
    return "Hello, " + name;
}

fn main() {
    let count: Number = 0;
    for (let i = 0; i < 3; i = i + 1) {
        count = count + 1;
    }
    view """<h1>Vortex Web</h1>""";
    print(greet("Developer"), count);
}
```

## Important limitations

- Type checking is deliberately conservative and only validates supported, explicit annotations and common operators.
- Function-call return types are not yet inferred across the whole program.
- Native compilation is not implemented in this release. The compiler remains a JavaScript backend; the architecture can be extended with a separate backend later.
- The current HTML rendering helper inserts markup directly. Do not pass untrusted user input into `html()` or `view` templates.
- This is a development milestone, not a production-stable release.
