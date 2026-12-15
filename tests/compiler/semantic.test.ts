import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileProject, compileSource } from "../../core/vortex-compiler/index.js";
import { formatDiagnostic } from "../../core/vortex-diagnostics/index.js";
import { CORPUS, fsHost, listVweb } from "./helpers.js";

/** Golden tests: `// expect: CODE line:col` comments list every diagnostic exactly. */
for (const file of listVweb("semantic")) {
  test(`golden diagnostics: ${file.replace(CORPUS + "/", "")}`, () => {
    const expected = [...readFileSync(file, "utf8").matchAll(/\/\/ expect: (VX\d+) (\d+):(\d+)/g)]
      .map((m) => `${m[1]} ${m[2]}:${m[3]}`).sort();
    const actual = compileProject(file, fsHost).diagnostics.map((d) => `${d.code} ${d.span.line}:${d.span.col}`).sort();
    assert.deepEqual(actual, expected);
  });
}

const codes = (src: string) => compileSource(src).diagnostics.map((d) => d.code);

test("warnings do not block code generation", () => {
  const r = compileSource("fn f(a) { return a; }\nf(1, 2);\nreturn 1;");
  assert.deepEqual(codes("fn f(a) { return a; }\nf(1, 2);\nreturn 1;").sort(), ["VX3004", "VX3005"]);
  assert.notEqual(r.js, null);
});

test("errors suppress code generation", () => {
  assert.equal(compileSource("print(nope);").js, null);
});

test("shadowing in a nested scope is allowed", () => {
  assert.deepEqual(codes("let x = 1;\nfn f() { let x = 2; return x; }\nprint(f(), x);"), []);
});

test("parameters are visible in the body and may not be duplicated", () => {
  assert.deepEqual(codes("fn f(a, a) { return a; }"), ["VX3003"]);
  assert.deepEqual(codes("fn f(a, b) { return a + b; }"), []);
});

test("break inside a function does not see an outer loop", () => {
  assert.deepEqual(codes("while (true) { fn f() { break; } break; }"), ["VX3006"]);
});

test("type checker: Any accepts every value (fix over the Python reference)", () => {
  assert.deepEqual(codes('let a: Any = 5; a = "s";'), []);
});

test("type checker: error messages carry both types", () => {
  const d = compileSource('let a: Number = "x";').diagnostics[0]!;
  assert.match(d.message, /declared Number, assigned String/);
  assert.equal(formatDiagnostic(d), "main.vweb:1:17: error VX4001: a: declared Number, assigned String");
});

test("type checker: return type mismatch", () => {
  assert.deepEqual(codes("fn f(): Number { return true; }"), ["VX4001"]);
});
