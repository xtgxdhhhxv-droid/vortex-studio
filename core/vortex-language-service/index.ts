/**
 * VORTEX Language Service — editor intelligence backed by the real lexer.
 * This first milestone provides context-aware symbol and keyword completion.
 */
import { KEYWORDS, lex } from "../vortex-lexer/index.js";

export type CompletionKind = "keyword" | "function" | "variable" | "view" | "component";
export interface VortexCompletion {
  label: string;
  insertText: string;
  kind: CompletionKind;
  detail: string;
  sortText: string;
}

const COMPONENTS = [
  ["heading", "heading(\"Title\")", "Render a heading"],
  ["text", "text(\"Text\")", "Render text"],
  ["button", "button(\"Label\")", "Render a button"],
  ["divider", "divider()", "Render a divider"],
] as const;
const KEYWORD_DETAILS: Record<string, string> = {
  app: "Declare an application", view: "Declare a view", fn: "Declare a function",
  let: "Declare a mutable variable", const: "Declare a constant", return: "Return a value",
  if: "Conditional statement", else: "Alternative branch", while: "While loop", for: "For loop",
  break: "Exit the current loop", continue: "Continue the current loop", import: "Import a module",
  export: "Export a declaration", true: "Boolean true", false: "Boolean false", null: "Null value",
};

function offsetAt(source: string, line: number, col: number): number {
  let offset = 0;
  for (let current = 1; current < line; current++) {
    const next = source.indexOf("\n", offset);
    if (next < 0) return source.length;
    offset = next + 1;
  }
  return Math.min(source.length, offset + Math.max(0, col - 1));
}

/** Return completion candidates at a UTF-16 source offset. */
export function complete(source: string, cursorOffset: number): VortexCompletion[] {
  const safeOffset = Math.max(0, Math.min(source.length, cursorOffset));
  const before = source.slice(0, safeOffset);
  const prefixMatch = /[\p{L}_][\p{L}\p{N}_]*$/u.exec(before);
  const prefix = prefixMatch?.[0] ?? "";
  const lineStart = before.lastIndexOf("\n") + 1;
  const lineBefore = before.slice(lineStart);
  const inString = (() => {
    let quote = "";
    for (let i = 0; i < lineBefore.length; i++) {
      const c = lineBefore[i]!;
      if (c === "\\") { i++; continue; }
      if ((c === '"' || c === "'") && (!quote || quote === c)) quote = quote ? "" : c;
    }
    return Boolean(quote);
  })();
  if (inString || lineBefore.trimStart().startsWith("//") || lineBefore.trimStart().startsWith("#")) return [];

  const beforeCursor = source.slice(0, safeOffset - prefix.length);
  const { tokens } = lex(beforeCursor, "<completion>");
  const found = new Map<string, VortexCompletion>();
  const add = (item: VortexCompletion) => {
    if (!prefix || item.label.toLocaleLowerCase().startsWith(prefix.toLocaleLowerCase())) {
      if (!found.has(item.label)) found.set(item.label, item);
    }
  };

  for (const keyword of KEYWORDS) add({ label: keyword, insertText: keyword, kind: "keyword", detail: KEYWORD_DETAILS[keyword] ?? "VORTEX keyword", sortText: `1-${keyword}` });
  for (const [name, insertText, detail] of COMPONENTS) add({ label: name, insertText, kind: "component", detail, sortText: `0-${name}` });

  for (let i = 0; i < tokens.length - 1; i++) {
    const token = tokens[i]!;
    if (token.kind !== "KEYWORD") continue;
    const next = tokens[i + 1];
    if (!next || next.kind !== "IDENT") continue;
    if (token.value === "fn") add({ label: next.value, insertText: next.value, kind: "function", detail: "Function in this project", sortText: `0-${next.value}` });
    if (token.value === "let" || token.value === "const") add({ label: next.value, insertText: next.value, kind: "variable", detail: "Variable in this file", sortText: `0-${next.value}` });
    if (token.value === "view") add({ label: next.value, insertText: next.value, kind: "view", detail: "View in this application", sortText: `0-${next.value}` });
  }
  return [...found.values()].sort((a, b) => a.sortText.localeCompare(b.sortText) || a.label.localeCompare(b.label));
}

/** Monaco-friendly helper: convert a 1-based line/column to completion items. */
export function completeAt(source: string, line: number, column: number): VortexCompletion[] {
  return complete(source, offsetAt(source, line, column));
}
