import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import type { ProjectHost } from "../../core/vortex-compiler/index.js";

// Compiled tests live in dist/tests/compiler; the repo root is three levels up.
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const CORPUS = join(ROOT, "tests/corpus");

export const fsHost: ProjectHost = {
  readFile(p) { try { return readFileSync(p, "utf8"); } catch { return undefined; } },
};

export const listVweb = (dir: string): string[] =>
  readdirSync(join(CORPUS, dir)).filter((f) => f.endsWith(".vweb")).sort().map((f) => join(CORPUS, dir, f));

export function virtualHost(files: Record<string, string>): ProjectHost {
  return { readFile: (p) => files[p] };
}

export const pythonAvailable = spawnSync("python3", ["--version"]).status === 0;

/** Run the legacy Python 1.2.0 compiler (the conformance oracle). */
export function pythonCompile(entry: string): { ok: boolean; js: string; error: string } {
  const code = [
    "import sys",
    `sys.path.insert(0, ${JSON.stringify(join(ROOT, "reference/python"))})`,
    "from vortex.modules import compile_project",
    "js, _ = compile_project(sys.argv[1])",
    "sys.stdout.write(js)",
  ].join("\n");
  const r = spawnSync("python3", ["-I", "-c", code, entry], { encoding: "utf8" });
  return { ok: r.status === 0, js: r.stdout, error: r.stderr };
}

export const hasReference = existsSync(join(ROOT, "reference/python/vortex"));
