/**
 * Module loader + bundler. Same import semantics as reference/python/modules.py
 * (relative paths, implicit ".vweb", depth-first inlining, each module once,
 * cycle detection). It talks to files only through `ProjectHost`, so the same
 * code serves the Node CLI and the browser IDE's virtual file system.
 */
import { Codes, Diagnostic, Span, error } from "../vortex-diagnostics/index.js";
import { parse, Program, Stmt } from "../vortex-parser/index.js";

export interface ProjectHost {
  /** Return file contents, or undefined if it does not exist. */
  readFile(path: string): string | undefined;
}

/** POSIX-style path helpers (no Node `path`, so this stays browser-safe). */
export function normalizePath(p: string): string {
  const abs = p.startsWith("/");
  const out: string[] = [];
  for (const seg of p.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") { if (out.length && out[out.length - 1] !== "..") out.pop(); else if (!abs) out.push(".."); }
    else out.push(seg);
  }
  return (abs ? "/" : "") + out.join("/");
}
const dirname = (p: string) => { const i = p.lastIndexOf("/"); return i < 0 ? "" : i === 0 ? "/" : p.slice(0, i); };
const basename = (p: string) => p.slice(p.lastIndexOf("/") + 1);

export function resolveImport(fromFile: string, spec: string): string {
  let target = spec.startsWith("/") ? normalizePath(spec) : normalizePath(`${dirname(fromFile)}/${spec}`);
  if (basename(target).lastIndexOf(".") <= 0) target += ".vweb"; // Python: Path.suffix == ""
  return target;
}

export interface LoadedProject {
  entry: string;
  /** Entry module plus its dependencies, in the order they are inlined. */
  modules: { file: string; program: Program }[];
  /** All statements, imports expanded in place. */
  bundle: Program;
  diagnostics: Diagnostic[];
}

export function loadProject(entryFile: string, host: ProjectHost): LoadedProject {
  const entry = normalizePath(entryFile);
  const diagnostics: Diagnostic[] = [];
  const visited = new Set<string>();
  const active: string[] = [];
  const modules: LoadedProject["modules"] = [];
  const ordered: Stmt[] = [];

  const at = (file: string): Span => ({ file, line: 1, col: 1, endLine: 1, endCol: 1 });

  function visit(path: string, importSpan: Span | null) {
    if (active.includes(path)) {
      const chain = [...active, path].map(basename).join(" -> ");
      diagnostics.push(error(Codes.CircularImport, `circular import detected: ${chain}`, importSpan ?? at(path)));
      return;
    }
    if (visited.has(path)) return;
    const source = host.readFile(path);
    if (source === undefined) {
      diagnostics.push(error(Codes.ModuleNotFound, `module not found: ${path}`, importSpan ?? at(path)));
      return;
    }
    active.push(path);
    const { program, diagnostics: pd } = parse(source, path);
    diagnostics.push(...pd);
    modules.push({ file: path, program });
    for (const node of program.body) {
      if (node.kind === "import") visit(resolveImport(path, node.path), node.span);
      else ordered.push(node);
    }
    visited.add(path);
    active.pop();
  }

  visit(entry, null);
  return { entry, modules, bundle: { kind: "program", file: entry, body: ordered }, diagnostics };
}
