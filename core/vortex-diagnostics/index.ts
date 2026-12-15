/**
 * Structured diagnostics shared by every Vortex tool (CLI, Studio, LSP later).
 * Lines and columns are 1-based, matching the legacy Python implementation.
 * Pure TypeScript: no Node or DOM APIs, so it runs in the browser unchanged.
 */

export type Severity = "error" | "warning";

export interface Span {
  file: string;
  line: number;
  col: number;
  endLine: number;
  endCol: number; // exclusive
}

export interface Diagnostic {
  code: string;
  severity: Severity;
  message: string;
  span: Span;
}

/** Stable diagnostic codes. Never renumber a published code. */
export const Codes = {
  // Lexer
  UnexpectedChar: "VX1001",
  UnterminatedString: "VX1002",
  NewlineInString: "VX1003",
  // Parser
  ExpectedToken: "VX2001",
  ExpectedExpression: "VX2002",
  InvalidExport: "VX2003",
  InvalidComponentArgs: "VX2004",
  DuplicateView: "VX2005",
  // Semantic
  UndefinedName: "VX3001",
  AssignToConst: "VX3002",
  DuplicateDeclaration: "VX3003",
  ArityMismatch: "VX3004",
  ReturnOutsideFunction: "VX3005",
  BreakOutsideLoop: "VX3006",
  UseBeforeDeclaration: "VX3007",
  // Types
  TypeMismatch: "VX4001",
  UnknownType: "VX4002",
  // Modules
  ModuleNotFound: "VX5001",
  CircularImport: "VX5002",
  ModuleReadError: "VX5003",
} as const;

export function makeSpan(file: string, line: number, col: number, endLine = line, endCol = col + 1): Span {
  return { file, line, col, endLine, endCol };
}

export function error(code: string, message: string, span: Span): Diagnostic {
  return { code, severity: "error", message, span };
}

export function warning(code: string, message: string, span: Span): Diagnostic {
  return { code, severity: "warning", message, span };
}

export function hasErrors(diags: readonly Diagnostic[]): boolean {
  return diags.some((d) => d.severity === "error");
}

/** `file:line:col: error VX2001: message` (the format editors and CI parse). */
export function formatDiagnostic(d: Diagnostic): string {
  return `${d.span.file}:${d.span.line}:${d.span.col}: ${d.severity} ${d.code}: ${d.message}`;
}

/** Sort by file, then position, so output is deterministic. */
export function sortDiagnostics(diags: readonly Diagnostic[]): Diagnostic[] {
  return [...diags].sort(
    (a, b) =>
      a.span.file.localeCompare(b.span.file) || a.span.line - b.span.line || a.span.col - b.span.col,
  );
}
