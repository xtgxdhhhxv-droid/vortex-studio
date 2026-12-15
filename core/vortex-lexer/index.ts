/**
 * Vortex lexer. Mirrors reference/python/lexer.py token-for-token, with two
 * additions needed by tooling: end positions on every token, and error
 * recovery (it reports a diagnostic and keeps scanning instead of stopping).
 */
import { Codes, Diagnostic, error, makeSpan } from "../vortex-diagnostics/index.js";

export type TokenKind = "KEYWORD" | "IDENT" | "NUMBER" | "STRING" | "OP" | "EOF" | "(" | ")" | "{" | "}" | "[" | "]" | "," | ";" | "." | ":";

export interface Token {
  kind: TokenKind;
  value: string;
  line: number;
  col: number;
  endLine: number;
  endCol: number;
}

export const KEYWORDS: ReadonlySet<string> = new Set([
  "fn", "let", "const", "return", "if", "else", "while", "for",
  "true", "false", "null", "view", "app", "break", "continue", "import", "export",
]);

const isLetter = (ch: string) => ch !== "" && /\p{L}/u.test(ch);
const isDigit = (ch: string) => ch >= "0" && ch <= "9" && ch.length === 1;
const isIdentPart = (ch: string) => ch !== "" && (ch === "_" || /[\p{L}\p{Nd}]/u.test(ch));

export interface LexResult {
  tokens: Token[];
  diagnostics: Diagnostic[];
}

export function lex(source: string, file = "<input>"): LexResult {
  const tokens: Token[] = [];
  const diagnostics: Diagnostic[] = [];
  let i = 0, line = 1, col = 1;

  const peek = (n = 0) => (i + n < source.length ? source[i + n]! : "");
  const advance = (): string => {
    const ch = peek();
    i += 1;
    if (ch === "\n") { line += 1; col = 1; } else { col += 1; }
    return ch;
  };
  const add = (kind: TokenKind, value: string, l: number, c: number) =>
    tokens.push({ kind, value, line: l, col: c, endLine: line, endCol: col });

  function scanString(quote: string, triple: boolean): void {
    const l = line, c = col;
    const end = triple ? quote.repeat(3) : quote;
    for (let k = 0; k < end.length; k++) advance();
    let out = "";
    while (peek() !== "") {
      if (source.startsWith(end, i)) {
        for (let k = 0; k < end.length; k++) advance();
        add("STRING", out, l, c);
        return;
      }
      if (!triple && peek() === "\n") {
        // Recover: report, and emit what we have so the parser can continue.
        diagnostics.push(error(Codes.NewlineInString, "newline in string", makeSpan(file, l, c, line, col)));
        add("STRING", out, l, c);
        return;
      }
      const ch = advance();
      if (ch === "\\" && peek() !== "") {
        const esc = advance();
        out += esc === "n" ? "\n" : esc === "t" ? "\t" : esc === "r" ? "\r" : esc;
      } else {
        out += ch;
      }
    }
    diagnostics.push(error(Codes.UnterminatedString, "unterminated string", makeSpan(file, l, c, line, col)));
    add("STRING", out, l, c);
  }

  while (peek() !== "") {
    const ch = peek();
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n") { advance(); continue; }
    if (source.startsWith("//", i) || ch === "#") {
      while (peek() !== "" && peek() !== "\n") advance();
      continue;
    }
    if (ch === '"' || ch === "'") {
      scanString(ch, source.startsWith(ch.repeat(3), i));
      continue;
    }
    if (isDigit(ch)) {
      const l = line, c = col, start = i;
      while (isDigit(peek())) advance();
      if (peek() === "." && isDigit(peek(1))) {
        advance();
        while (isDigit(peek())) advance();
      }
      add("NUMBER", source.slice(start, i), l, c);
      continue;
    }
    if (isLetter(ch) || ch === "_") {
      const l = line, c = col, start = i;
      while (isIdentPart(peek())) advance();
      const word = source.slice(start, i);
      add(KEYWORDS.has(word) ? "KEYWORD" : "IDENT", word, l, c);
      continue;
    }
    const l = line, c = col;
    const two = source.slice(i, i + 2);
    if (two === "==" || two === "!=" || two === "<=" || two === ">=" || two === "&&" || two === "||") {
      advance(); advance(); add("OP", two, l, c); continue;
    }
    if ("+-*/%=<>!".includes(ch)) { advance(); add("OP", ch, l, c); continue; }
    if ("(){}[],;.:".includes(ch)) { advance(); add(ch as TokenKind, ch, l, c); continue; }
    // Unknown character: report and skip it so later errors are still found.
    advance();
    diagnostics.push(error(Codes.UnexpectedChar, `unexpected character ${JSON.stringify(ch)}`, makeSpan(file, l, c, line, col)));
  }
  tokens.push({ kind: "EOF", value: "", line, col, endLine: line, endCol: col });
  return { tokens, diagnostics };
}
