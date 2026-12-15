/**
 * Conformance against the legacy Python 1.2.0 compiler: for every valid
 * program the generated JavaScript must be byte-identical. This is what
 * "preserve compatibility" means in practice.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { compileProject } from "../../core/vortex-compiler/index.js";
import { formatDiagnostic, hasErrors } from "../../core/vortex-diagnostics/index.js";
import { CORPUS, fsHost, listVweb, pythonAvailable, pythonCompile } from "./helpers.js";

const opts = { skip: pythonAvailable ? false : "python3 not available" };

const valid = [
  ...listVweb("valid"),
  join(CORPUS, "examples/hello.vweb"),
  join(CORPUS, "examples/stage2_web.vweb"),
  join(CORPUS, "examples/module_demo/src/main.vweb"),
];

for (const file of valid) {
  test(`byte-identical JS: ${file.replace(CORPUS + "/", "")}`, opts, () => {
    const ts = compileProject(file, fsHost);
    assert.equal(hasErrors(ts.diagnostics), false, ts.diagnostics.map(formatDiagnostic).join("\n"));
    const py = pythonCompile(file);
    assert.equal(py.ok, true, `reference rejected a corpus file: ${py.error}`);
    assert.equal(ts.js, py.js);
  });
}

for (const file of listVweb("errors")) {
  test(`both reject: ${file.replace(CORPUS + "/", "")}`, opts, () => {
    assert.equal(pythonCompile(file).ok, false, "reference unexpectedly accepted it");
    assert.equal(hasErrors(compileProject(file, fsHost).diagnostics), true);
  });
}

for (const file of listVweb("extensions")) {
  test(`extension (TS accepts, Python rejects): ${file.replace(CORPUS + "/", "")}`, opts, () => {
    assert.equal(pythonCompile(file).ok, false);
    const ts = compileProject(file, fsHost);
    assert.equal(hasErrors(ts.diagnostics), false, ts.diagnostics.map(formatDiagnostic).join("\n"));
  });
}
