import { test } from "node:test";
import assert from "node:assert/strict";
import { lex } from "../../core/vortex-lexer/index.js";
import { parse } from "../../core/vortex-parser/index.js";
import { checkProject, compileProject } from "../../core/vortex-compiler/index.js";
import { resolveImport, normalizePath } from "../../core/vortex-compiler/project.js";
import { virtualHost } from "./helpers.js";

test("lexer: token kinds, values and end positions", () => {
  const { tokens, diagnostics } = lex("fn hello() { let x = true; }");
  assert.equal(diagnostics.length, 0);
  assert.deepEqual(tokens.slice(0, 3).map((t) => [t.kind, t.value, t.col, t.endCol]),
    [["KEYWORD", "fn", 1, 3], ["IDENT", "hello", 4, 9], ["(", "(", 9, 10]]);
});

test("lexer: triple-quoted strings keep newlines and report multi-line spans", () => {
  const { tokens } = lex('view """<h1>Hi</h1>\n<p>There</p>"""');
  assert.equal(tokens[1]!.value, "<h1>Hi</h1>\n<p>There</p>");
  assert.equal(tokens[1]!.endLine, 2);
});

test("lexer: reports and recovers from bad input", () => {
  const { diagnostics } = lex('let a = 1 @ 2 "oops');
  assert.deepEqual(diagnostics.map((d) => d.code), ["VX1001", "VX1002"]);
});

test("parser: spans cover whole nodes", () => {
  const { program } = parse("let total = 1 + 2;");
  const s = program.body[0]!;
  assert.deepEqual([s.span.line, s.span.col, s.span.endCol], [1, 1, 19]);
});

test("parser: reports several errors in one pass", () => {
  const { diagnostics, program } = parse("let a = ;\nfn ok() { }\nlet b = ;\n");
  assert.equal(diagnostics.length, 2);
  assert.equal(program.body.some((s) => s.kind === "fn"), true, "valid code between errors still parses");
});

test("parser: error recovery always makes progress (no infinite loop)", () => {
  for (const junk of ["}", "}}}}", "(((", "fn", "fn (", "let", "let x", "if (", "for (;;", ")"]) {
    assert.doesNotThrow(() => parse(junk));
  }
});

test("parser: else-if chains", () => {
  const { program, diagnostics } = parse("if (a) { } else if (b) { } else { }");
  assert.equal(diagnostics.length, 0);
  const s = program.body[0]!;
  assert.equal(s.kind === "if" && s.alternate?.kind, "if");
});

test("import path resolution", () => {
  assert.equal(resolveImport("/p/src/main.vweb", "../lib/greetings"), "/p/lib/greetings.vweb");
  assert.equal(resolveImport("/p/src/main.vweb", "./x.vweb"), "/p/src/x.vweb");
  assert.equal(normalizePath("/a/b/../c/./d"), "/a/c/d");
});

const lib = "export fn hi(n) { return \"hi \" + n; }\nexport const K = 7;\n";

test("modules: imports are inlined once, depth-first", () => {
  const host = virtualHost({
    "/p/main.vweb": 'import "lib"; import "lib"; print(hi("x"), K);',
    "/p/lib.vweb": lib,
  });
  const r = compileProject("/p/main.vweb", host);
  assert.deepEqual(r.diagnostics, []);
  assert.equal(r.js!.split("function hi").length - 1, 1);
});

test("modules: missing module is a diagnostic located at the import", () => {
  const r = compileProject("/p/main.vweb", virtualHost({ "/p/main.vweb": '\nimport "nope";' }));
  assert.equal(r.diagnostics[0]!.code, "VX5001");
  assert.equal(r.diagnostics[0]!.span.line, 2);
  assert.equal(r.js, null);
});

test("modules: circular imports are detected", () => {
  const host = virtualHost({ "/p/a.vweb": 'import "b";', "/p/b.vweb": 'import "a";' });
  const r = compileProject("/p/a.vweb", host);
  assert.equal(r.diagnostics[0]!.code, "VX5002");
  assert.match(r.diagnostics[0]!.message, /a\.vweb -> b\.vweb -> a\.vweb/);
});

test("modules: errors in imported files are reported against that file", () => {
  const host = virtualHost({ "/p/main.vweb": 'import "bad"; print(1);', "/p/bad.vweb": "let x = ;" });
  const { diagnostics } = checkProject("/p/main.vweb", host);
  assert.equal(diagnostics[0]!.span.file, "/p/bad.vweb");
});

test("modules: imported modules are type-checked (Python `check` skipped them)", () => {
  const host = virtualHost({ "/p/main.vweb": 'import "bad";', "/p/bad.vweb": 'let n: Number = "s";' });
  assert.equal(checkProject("/p/main.vweb", host).diagnostics[0]!.code, "VX4001");
});

test("modules: duplicate names across modules are reported", () => {
  const host = virtualHost({ "/p/main.vweb": 'import "a"; fn dup() {}', "/p/a.vweb": "fn dup() {}" });
  assert.equal(checkProject("/p/main.vweb", host).diagnostics[0]!.code, "VX3003");
});

test("language: app/view component syntax compiles into a browser runtime", () => {
  const source = `app "BookStore" {
  view Home {
    heading("Vortex Book Store")
    text("Discover books")
    button("Explore")
    divider()
  }
}`;
  const r = compileProject("/p/main.vweb", virtualHost({ "/p/main.vweb": source }));
  assert.deepEqual(r.diagnostics, []);
  assert.match(r.js!, /__v_mountApp\("BookStore"/);
  assert.match(r.js!, /component:"heading"/);
  assert.match(r.js!, /component:"button"/);
});

test("language: app blocks require at least one view", () => {
  const { diagnostics } = parse('app "Empty" { }');
  assert.equal(diagnostics.length, 1);
  assert.match(diagnostics[0]!.message, /at least one view/);
});


test("language: UI component arity is validated", () => {
  const { diagnostics } = parse('app "Bad" { view Home { heading() } }');
  assert.equal(diagnostics[0]!.code, "VX2004");
});

test("language: duplicate view names are rejected", () => {
  const { diagnostics } = parse('app "Bad" { view Home { } view Home { } }');
  assert.equal(diagnostics[0]!.code, "VX2005");
});


test("language: VORTEX 3.1 basic UI components compile and render", () => {
  const source = `app "Studio" {
  view Home {
    heading("Welcome")
    card("Project workspace")
    badge("ACTIVE")
    code("print(1)")
    input("Project name")
    image("assets/logo.png")
    list("Compiler\\nRuntime")
    button("Open")
    divider()
  }
}`;
  const result = compileProject("/p/main.vweb", virtualHost({ "/p/main.vweb": source }));
  assert.deepEqual(result.diagnostics, []);
  assert.match(result.js!, /case "card"/);
  assert.match(result.js!, /case "badge"/);
  assert.match(result.js!, /case "input"/);
  assert.match(result.js!, /case "image"/);
  assert.match(result.js!, /case "list"/);
});
