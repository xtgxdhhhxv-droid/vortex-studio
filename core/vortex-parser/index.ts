/**
 * Recursive-descent parser. Grammar and precedence match
 * reference/python/parser.py. Differences (all additive or tooling-only):
 *  - every node has a span;
 *  - `else if` is accepted (the Python parser rejected it);
 *  - errors are collected with statement-level recovery instead of aborting.
 */
import { Codes, Diagnostic, Span, error, makeSpan } from "../vortex-diagnostics/index.js";
import { lex, Token, TokenKind } from "../vortex-lexer/index.js";
import type {
  AppStmt, AssignStmt, Block, Expr, FnDecl, IfStmt, Param, Program, Stmt, VarDecl, ViewDecl, UiElement,
} from "./ast.js";

export * from "./ast.js";

class ParseAbort extends Error {
  constructor(public diagnostic: Diagnostic) { super(diagnostic.message); }
}

const PRECEDENCE: Record<string, number> = {
  "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, ">": 4, "<=": 4, ">=": 4,
  "+": 5, "-": 5, "*": 6, "/": 6, "%": 6,
};

const STATEMENT_START = new Set(["fn", "let", "const", "return", "if", "while", "for", "break", "continue", "view", "app", "import", "export"]);

class Parser {
  i = 0;
  diagnostics: Diagnostic[] = [];
  constructor(private t: Token[], private file: string) {}

  private cur(): Token { return this.t[this.i]!; }
  private prev(): Token { return this.t[Math.max(0, this.i - 1)]!; }
  private check(kind: TokenKind, value?: string): boolean {
    const t = this.cur();
    return t.kind === kind && (value === undefined || t.value === value);
  }
  private take(): Token { const t = this.cur(); if (t.kind !== "EOF") this.i += 1; return t; }
  private match(kind: TokenKind, value?: string): Token | null {
    return this.check(kind, value) ? this.take() : null;
  }
  private tokSpan(t: Token): Span { return makeSpan(this.file, t.line, t.col, t.endLine, t.endCol); }
  /** Span from token `a` start to the end of the last consumed token. */
  private spanFrom(a: Token): Span {
    const b = this.prev();
    return makeSpan(this.file, a.line, a.col, b.endLine, b.endCol);
  }
  private spanOfNodes(a: Span, b: Span): Span {
    return makeSpan(this.file, a.line, a.col, b.endLine, b.endCol);
  }
  private expect(kind: TokenKind, value?: string): Token {
    if (!this.check(kind, value)) {
      const t = this.cur();
      throw new ParseAbort(error(Codes.ExpectedToken, `expected ${value ?? kind}, got ${t.value || t.kind}`, this.tokSpan(t)));
    }
    return this.take();
  }

  parseProgram(): Program {
    const body: Stmt[] = [];
    while (!this.check("EOF")) {
      const s = this.safeStatement();
      if (s) body.push(s);
    }
    return { kind: "program", file: this.file, body };
  }

  /** Parse one statement; on error record it and skip to a safe restart point. */
  private safeStatement(): Stmt | null {
    const start = this.i;
    try {
      return this.statement();
    } catch (e) {
      if (!(e instanceof ParseAbort)) throw e;
      this.diagnostics.push(e.diagnostic);
      this.synchronize(start);
      return null;
    }
  }

  private synchronize(start: number): void {
    if (this.i === start && !this.check("EOF")) this.i += 1; // guarantee progress
    while (!this.check("EOF")) {
      if (this.t[this.i - 1]?.kind === ";") return;
      if (this.check("}")) return;
      if (this.cur().kind === "KEYWORD" && STATEMENT_START.has(this.cur().value)) return;
      this.i += 1;
    }
  }

  private block(): Block {
    const open = this.expect("{");
    const body: Stmt[] = [];
    while (!this.check("}") && !this.check("EOF")) {
      const s = this.safeStatement();
      if (s) body.push(s);
      // `}` left by synchronize() belongs to this block, not a stray one.
    }
    this.expect("}");
    return { kind: "block", span: this.spanFrom(open), body };
  }

  private typeName(): string { return this.expect("IDENT").value; }

  private declaration(keyword: "let" | "const", semicolon = true): VarDecl {
    const kw = this.take();
    const nameTok = this.expect("IDENT");
    const annotation = this.match(":") ? this.typeName() : null;
    this.expect("OP", "=");
    const init = this.expression();
    if (semicolon) this.match(";");
    return { kind: keyword, span: this.spanFrom(kw), name: nameTok.value, nameSpan: this.tokSpan(nameTok), annotation, init };
  }

  private assignment(semicolon = true): AssignStmt {
    const nameTok = this.expect("IDENT");
    this.expect("OP", "=");
    const value = this.expression();
    if (semicolon) this.match(";");
    return { kind: "assign", span: this.spanFrom(nameTok), name: nameTok.value, nameSpan: this.tokSpan(nameTok), value };
  }

  private fn(): FnDecl {
    const kw = this.take();
    const nameTok = this.expect("IDENT");
    this.expect("(");
    const params: Param[] = [];
    if (!this.check(")")) {
      do {
        const p = this.expect("IDENT");
        const type = this.match(":") ? this.typeName() : null;
        params.push({ name: p.value, type, span: this.tokSpan(p) });
      } while (this.match(","));
    }
    this.expect(")");
    const returnType = this.match(":") ? this.typeName() : null;
    const body = this.block();
    return { kind: "fn", span: this.spanFrom(kw), name: nameTok.value, nameSpan: this.tokSpan(nameTok), params, returnType, body };
  }

  private ifStatement(): IfStmt {
    const kw = this.take();
    this.expect("("); const test = this.expression(); this.expect(")");
    const consequent = this.block();
    let alternate: Block | IfStmt | null = null;
    if (this.match("KEYWORD", "else")) {
      alternate = this.check("KEYWORD", "if") ? this.ifStatement() : this.block();
    }
    return { kind: "if", span: this.spanFrom(kw), test, consequent, alternate };
  }

  private appStatement(): AppStmt {
    const start = this.expect("KEYWORD", "app");
    const name = this.expect("STRING");
    this.expect("{");
    const views: ViewDecl[] = [];
    const viewNames = new Set<string>();
    while (!this.check("}") && !this.check("EOF")) {
      const viewStart = this.expect("KEYWORD", "view");
      const viewName = this.expect("IDENT");
      if (viewNames.has(viewName.value)) throw new ParseAbort(error(Codes.DuplicateView, `duplicate view '${viewName.value}'`, this.tokSpan(viewName)));
      viewNames.add(viewName.value);
      this.expect("{");
      const elements: UiElement[] = [];
      while (!this.check("}") && !this.check("EOF")) {
        const component = this.expect("IDENT");
        const allowed = new Set(["heading", "text", "button", "divider", "card", "badge", "code", "input", "image", "list"]);
        if (!allowed.has(component.value)) {
          throw new ParseAbort(error(Codes.ExpectedToken, `unknown UI component '${component.value}'`, this.tokSpan(component)));
        }
        this.expect("(");
        const args: Expr[] = [];
        if (!this.check(")")) {
          args.push(this.expression());
          while (this.match(",")) args.push(this.expression());
        }
        this.expect(")"); this.match(";");
        const expectedArgs = component.value === "divider" ? 0 : 1;
        if (args.length !== expectedArgs) {
          throw new ParseAbort(error(Codes.InvalidComponentArgs,
            `${component.value}() expects ${expectedArgs} argument${expectedArgs === 1 ? "" : "s"}, got ${args.length}`,
            this.tokSpan(component)));
        }
        elements.push({ component: component.value, args, span: this.spanFrom(component) });
      }
      this.expect("}");
      views.push({ name: viewName.value, nameSpan: this.tokSpan(viewName), elements, span: this.spanFrom(viewStart) });
    }
    this.expect("}");
    if (views.length === 0) throw new ParseAbort(error(Codes.ExpectedToken, "an app must contain at least one view", this.spanFrom(start)));
    return { kind: "app", span: this.spanFrom(start), name: name.value, nameSpan: this.tokSpan(name), views };
  }

  private statement(): Stmt {
    const first = this.cur();
    if (this.check("KEYWORD", "import")) {
      this.take();
      const path = this.expect("STRING").value;
      this.match(";");
      return { kind: "import", span: this.spanFrom(first), path };
    }
    if (this.check("KEYWORD", "export")) {
      this.take();
      const child = this.statement();
      if (child.kind !== "fn" && child.kind !== "let" && child.kind !== "const") {
        throw new ParseAbort(error(Codes.InvalidExport, "export can only be used with a function or variable declaration", this.spanFrom(first)));
      }
      return { kind: "export", span: this.spanFrom(first), declaration: child };
    }
    if (this.check("KEYWORD", "app")) return this.appStatement();
    if (this.check("KEYWORD", "fn")) return this.fn();
    if (this.check("KEYWORD", "let")) return this.declaration("let");
    if (this.check("KEYWORD", "const")) return this.declaration("const");
    if (this.match("KEYWORD", "return")) {
      const value = this.check(";") || this.check("}") ? null : this.expression();
      this.match(";");
      return { kind: "return", span: this.spanFrom(first), value };
    }
    if (this.check("KEYWORD", "if")) return this.ifStatement();
    if (this.match("KEYWORD", "while")) {
      this.expect("("); const test = this.expression(); this.expect(")");
      const body = this.block();
      return { kind: "while", span: this.spanFrom(first), test, body };
    }
    if (this.match("KEYWORD", "for")) {
      this.expect("(");
      let init: VarDecl | AssignStmt | null = null;
      if (this.check("KEYWORD", "let")) init = this.declaration("let", false);
      else if (this.check("KEYWORD", "const")) init = this.declaration("const", false);
      else if (!this.check(";")) init = this.assignment(false);
      this.expect(";");
      const test = this.check(";") ? null : this.expression();
      this.expect(";");
      const update = this.check(")") ? null : this.assignment(false);
      this.expect(")");
      const body = this.block();
      return { kind: "for", span: this.spanFrom(first), init, test, update, body };
    }
    if (this.match("KEYWORD", "break")) { this.match(";"); return { kind: "break", span: this.spanFrom(first) }; }
    if (this.match("KEYWORD", "continue")) { this.match(";"); return { kind: "continue", span: this.spanFrom(first) }; }
    if (this.match("KEYWORD", "view")) {
      const tok = this.expect("STRING");
      this.match(";");
      return { kind: "view", span: this.spanFrom(first), html: tok.value };
    }
    const next = this.t[this.i + 1];
    if (this.check("IDENT") && next && next.kind === "OP" && next.value === "=") return this.assignment();
    const expr = this.expression();
    this.match(";");
    return { kind: "expr", span: this.spanFrom(first), expr };
  }

  private expression(minp = 0): Expr {
    let left = this.prefix();
    while (this.check("OP") && PRECEDENCE[this.cur().value] !== undefined && PRECEDENCE[this.cur().value]! >= minp) {
      const op = this.take().value;
      const right = this.expression(PRECEDENCE[op]! + 1);
      left = { kind: "binary", span: this.spanOfNodes(left.span, right.span), op, left, right };
    }
    return left;
  }

  private prefix(): Expr {
    const t = this.cur();
    if (this.check("OP") && (t.value === "!" || t.value === "-")) {
      this.take();
      const operand = this.expression(7);
      return { kind: "unary", span: this.spanOfNodes(this.tokSpan(t), operand.span), op: t.value, operand };
    }
    if (this.match("(")) {
      const e = this.expression();
      this.expect(")");
      return e; // parentheses are not represented, as in the Python AST
    }
    if (this.match("NUMBER")) return { kind: "number", span: this.tokSpan(t), value: t.value };
    if (this.match("STRING")) return { kind: "string", span: this.tokSpan(t), value: t.value };
    if (this.match("KEYWORD", "true")) return { kind: "bool", span: this.tokSpan(t), value: true };
    if (this.match("KEYWORD", "false")) return { kind: "bool", span: this.tokSpan(t), value: false };
    if (this.match("KEYWORD", "null")) return { kind: "null", span: this.tokSpan(t) };
    if (this.match("IDENT")) {
      if (this.match("(")) {
        const args: Expr[] = [];
        if (!this.check(")")) {
          args.push(this.expression());
          while (this.match(",")) args.push(this.expression());
        }
        this.expect(")");
        return { kind: "call", span: this.spanFrom(t), callee: t.value, calleeSpan: this.tokSpan(t), args };
      }
      return { kind: "name", span: this.tokSpan(t), name: t.value };
    }
    throw new ParseAbort(error(Codes.ExpectedExpression, `expected expression, got ${t.value || t.kind}`, this.tokSpan(t)));
  }
}

export interface ParseResult { program: Program; diagnostics: Diagnostic[] }

export function parse(source: string, file = "<input>"): ParseResult {
  const lexed = lex(source, file);
  const parser = new Parser(lexed.tokens, file);
  const program = parser.parseProgram();
  return { program, diagnostics: [...lexed.diagnostics, ...parser.diagnostics] };
}
