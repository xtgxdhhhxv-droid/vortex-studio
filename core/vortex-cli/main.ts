#!/usr/bin/env node
/**
 * vortex CLI (TypeScript core): --version, check, build, run.
 * `init`, `add`, `install`, `list` still live in the Python reference
 * implementation and are not ported yet.
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { checkProject, compileProject } from "../vortex-compiler/index.js";
import { formatDiagnostic, hasErrors } from "../vortex-diagnostics/index.js";

export const VERSION = "3.0.0-alpha.2 (TypeScript core)";

const host = {
  readFile(p: string): string | undefined {
    try { return readFileSync(p, "utf8"); } catch { return undefined; }
  },
};

function printDiags(diags: ReturnType<typeof checkProject>["diagnostics"]) {
  for (const d of diags) console.error(formatDiagnostic(d));
}

export function main(argv: string[]): number {
  const [command, source] = argv;
  if (command === "--version" || command === "-v") { console.log(`Vortex ${VERSION}`); return 0; }
  if (!command || !["check", "build", "run"].includes(command) || !source) {
    console.error("usage: vortex --version | vortex <check|build|run> <file.vweb>");
    return 2;
  }
  const entry = resolve(source);

  if (command === "check") {
    const { diagnostics } = checkProject(entry, host);
    printDiags(diagnostics);
    if (hasErrors(diagnostics)) return 1;
    console.log(`OK: ${entry} (Vortex ${VERSION})`);
    return 0;
  }

  const { js, diagnostics } = compileProject(entry, host);
  printDiags(diagnostics);
  if (js === null) return 1;

  if (command === "build") {
    const out = entry.replace(/\.[^./\\]+$/, "") + ".js";
    writeFileSync(out, js, "utf8");
    console.log(`Built: ${out}`);
    return 0;
  }

  const dir = mkdtempSync(resolve(tmpdir(), "vortex-"));
  const file = resolve(dir, "out.js");
  try {
    writeFileSync(file, js, "utf8");
    return spawnSync(process.execPath, [file], { stdio: "inherit" }).status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

process.exitCode = main(process.argv.slice(2));
