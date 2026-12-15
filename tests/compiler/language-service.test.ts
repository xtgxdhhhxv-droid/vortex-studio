import test from "node:test";
import assert from "node:assert/strict";
import { complete, completeAt } from "../../core/vortex-language-service/index.js";

test("completion suggests VORTEX keywords by typed prefix", () => {
  const labels = complete("a", 1).map(x => x.label);
  assert.ok(labels.includes("app"));
  assert.ok(!labels.includes("while"));
});

test("completion includes declarations from the current source", () => {
  const source = "fn calculate() { return 1 }\nlet amount = 2\nview Home {}\nca";
  const labels = complete(source, source.length).map(x => x.label);
  assert.ok(labels.includes("calculate"));
  assert.ok(labels.includes("amount") === false); // prefix is `ca`
});

test("completion filters out strings and comments", () => {
  assert.deepEqual(complete('text("ap', 8), []);
  assert.deepEqual(complete('// ap', 5), []);
});

test("line/column completion uses source coordinates", () => {
  const labels = completeAt("app \"Demo\" {\n  vie", 2, 6).map(x => x.label);
  assert.ok(labels.includes("view"));
});
