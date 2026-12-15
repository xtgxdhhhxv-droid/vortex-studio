# Vortex Language Specification — 1.0.0 Foundation

**Status:** Experimental implementation specification. This document describes the syntax currently implemented by the compiler. It is not a promise of long-term compatibility.

## 1. Source format

- File extension: `.vweb`
- Character encoding: UTF-8
- Identifiers: ASCII letters or underscore initially, then ASCII letters, digits, or underscore.
- Whitespace and newlines separate tokens and are otherwise ignored.
- Comments: `// comment` and `# comment`, through end of line.

## 2. Keywords

`fn`, `let`, `const`, `return`, `if`, `else`, `while`, `true`, `false`, `null`, `view`.

## 3. Declarations and functions

```vortex
fn add(left, right) {
    return left + right;
}

fn main() {
    let result = add(2, 3);
    const title = "Vortex";
    print(title, result);
}
```

`let` declares a mutable binding. `const` declares a binding intended to be constant; enforcement of reassignment is not yet implemented in this foundation release. Functions use positional parameters.

## 4. Assignment

```vortex
fn main() {
    let count = 0;
    count = count + 1;
    print(count);
}
```

Assignment is a statement. The left-hand side must be a simple identifier. Compound assignment (`+=`) and assignment expressions are not implemented.

## 5. Control flow

```vortex
if (ready) {
    print("ready");
} else {
    print("not ready");
}

while (count < 3) {
    count = count + 1;
}
```

Conditions are emitted as JavaScript expressions. There are no `for`, `break`, or `continue` statements in this version.

## 6. Expressions and operators

Supported primary values: decimal numbers, quoted strings, `true`, `false`, `null`, identifiers, parenthesized expressions and function calls.

Supported operators, from lower to higher precedence:
- `||`
- `&&`
- `==`, `!=`
- `<`, `>`, `<=`, `>=`
- `+`, `-`
- `*`, `/`, `%`
- unary `!`, unary `-`

Operator semantics follow JavaScript output semantics in this release. Static type rules and numeric overflow guarantees are not defined yet.

## 7. HTML templates

```vortex
fn main() {
    view """
    <section>
      <h1>Welcome</h1>
    </section>
    """;
}
```

A `view` statement accepts a triple-quoted string and passes it to the generated HTML helper. The helper inserts it into `document.body` when run in a browser, or writes it to stdout under Node.js. Template interpolation, escaping directives, components and server-side rendering are not implemented.

## 8. Built-ins

- `print(values...)`: writes values to `console.log`.
- `html(markup)`: inserts markup into the browser document or writes it to stdout in Node.js.

**Security:** `html` and `view` are raw HTML insertion features. The language does not sanitize markup. Never insert untrusted input directly.

## 9. Compilation

The pipeline is:

1. Lexer: source text to tokens.
2. Parser: tokens to an abstract syntax tree (AST).
3. JavaScript backend: AST to JavaScript source.
4. Optional Node.js execution through the CLI.

JavaScript is the sole backend in 1.0.0. There is no native machine-code or WebAssembly target in this release.

## 10. Error handling

Lexical and parse errors report a source line and column where available. Semantic analysis, type diagnostics and rich source spans are future work.
