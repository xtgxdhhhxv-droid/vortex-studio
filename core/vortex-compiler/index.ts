import { Diagnostic, hasErrors, sortDiagnostics } from "../vortex-diagnostics/index.js";
import { parse } from "../vortex-parser/index.js";
import { generateJs } from "./codegen.js";
import { analyze } from "./semantic.js";
import { loadProject, ProjectHost } from "./project.js";
import { typecheck } from "./typecheck.js";

export { generateJs, analyze, typecheck, loadProject };
export type { ProjectHost };

export interface CompileResult {
  /** Generated JavaScript; null when there are errors (warnings do not block). */
  js: string | null;
  diagnostics: Diagnostic[];
}

/**
 * Check a whole project: parse every module, type-check each module on its
 * own (types do not cross modules yet), and run semantic analysis on the
 * bundle. Stops after syntax errors because later phases would only add noise.
 */
export function checkProject(entry: string, host: ProjectHost): { diagnostics: Diagnostic[]; bundle: ReturnType<typeof loadProject>["bundle"] } {
  const project = loadProject(entry, host);
  const diagnostics = [...project.diagnostics];
  if (!hasErrors(diagnostics)) {
    for (const m of project.modules) diagnostics.push(...typecheck(m.program));
    diagnostics.push(...analyze(project.bundle));
  }
  return { diagnostics: sortDiagnostics(diagnostics), bundle: project.bundle };
}

export function compileProject(entry: string, host: ProjectHost): CompileResult {
  const { diagnostics, bundle } = checkProject(entry, host);
  return { js: hasErrors(diagnostics) ? null : generateJs(bundle), diagnostics };
}

/** Single-source convenience for the editor and tests (imports are not allowed). */
export function compileSource(source: string, file = "main.vweb"): CompileResult {
  return compileProject(file, { readFile: (p) => (p === file ? source : undefined) });
}
