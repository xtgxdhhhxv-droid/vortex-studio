/**
 * Semantic analysis: name resolution, constness, duplicate declarations,
 * call arity, and control-flow placement. New in the TypeScript core: the
 * Python 1.2.0 compiler had none of this (`print(undefinedVar)` compiled fine).
 *
 * Rules, and how they treat existing programs:
 *  - errors (VX3001, 3002, 3003, 3006, 3007) are things JavaScript itself would
 *    reject or throw on at runtime;
 *  - warnings (VX3004 arity, VX3005 top-level return) cover things that ran
 *    before, so they never fail a build.
 * Functions are hoisted and their bodies analysed after the enclosing block,
 * so mutual recursion and "helper defined below main" keep working.
 */
import { Codes, Diagnostic, Span, error, warning } from "../vortex-diagnostics/index.js";
import { BUILTINS } from "../vortex-runtime/index.js";
import type { Block, Expr, FnDecl, Program, Stmt } from "../vortex-parser/index.js";

type SymKind = "let" | "const" | "fn" | "param";
interface Sym { kind: SymKind; span: Span; arity?: number }

class Scope {
  syms = new Map<string, Sym>();
  /** let/const names in this block not yet reached (for use-before-declaration). */
  pending = new Set<string>();
  constructor(public parent: Scope | null) {}
  lookup(name: string): Sym | undefined {
    for (let s: Scope | null = this; s; s = s.parent) {
      const f = s.syms.get(name);
      if (f) return f;
    }
    return undefined;
  }
  isPendingInChain(name: string): boolean {
    for (let s: Scope | null = this; s; s = s.parent) {
      if (s.syms.has(name)) return false;
      if (s.pending.has(name)) return true;
    }
    return false;
  }
}

interface Ctx { inFunction: boolean; inLoop: boolean }

export function analyze(program: Program): Diagnostic[] {
  const diags: Diagnostic[] = [];

  /** Set a symbol; duplicates were already reported by checkDuplicates. */
  const declare = (scope: Scope, name: string, sym: Sym) => {
    if (!scope.syms.has(name)) scope.syms.set(name, sym);
  };

  const report = (name: string, at: Span, prev: Span) =>
    diags.push(error(Codes.DuplicateDeclaration,
      `'${name}' is already declared in this scope (at ${prev.file}:${prev.line}:${prev.col})`, at));

  /** Report redeclarations in source order, against params and earlier declarations. */
  function checkDuplicates(body: readonly Stmt[], scope: Scope) {
    const seen = new Map<string, Span>();
    for (const [name, sym] of scope.syms) seen.set(name, sym.span); // params
    for (const s of body) {
      const d = s.kind === "export" ? s.declaration : s;
      if (d.kind !== "fn" && d.kind !== "let" && d.kind !== "const") continue;
      const prev = seen.get(d.name);
      if (prev) report(d.name, d.nameSpan, prev); else seen.set(d.name, d.nameSpan);
    }
  }

  function resolve(scope: Scope, name: string, span: Span, what: string): Sym | undefined {
    const sym = scope.lookup(name);
    if (sym) return sym;
    if (scope.isPendingInChain(name)) {
      diags.push(error(Codes.UseBeforeDeclaration, `'${name}' is used before its declaration`, span));
    } else {
      diags.push(error(Codes.UndefinedName, `undefined ${what} '${name}'`, span));
    }
    return undefined;
  }

  function expr(e: Expr, scope: Scope) {
    switch (e.kind) {
      case "name": resolve(scope, e.name, e.span, "name"); break;
      case "unary": expr(e.operand, scope); break;
      case "binary": expr(e.left, scope); expr(e.right, scope); break;
      case "call": {
        for (const a of e.args) expr(a, scope);
        const sym = scope.lookup(e.callee);
        if (sym) {
          if (sym.kind === "fn" && sym.arity !== undefined && sym.arity !== e.args.length) {
            diags.push(warning(Codes.ArityMismatch,
              `'${e.callee}' expects ${sym.arity} argument${sym.arity === 1 ? "" : "s"}, got ${e.args.length}`, e.span));
          }
        } else if (!(e.callee in BUILTINS)) {
          resolve(scope, e.callee, e.calleeSpan, "function");
        }
        break;
      }
      default: break;
    }
  }

  function collectPending(body: readonly Stmt[], scope: Scope) {
    for (const s of body) {
      const d = s.kind === "export" ? s.declaration : s;
      if (d.kind === "let" || d.kind === "const") scope.pending.add(d.name);
    }
  }

  function hoistFunctions(body: readonly Stmt[], scope: Scope) {
    for (const s of body) {
      const d = s.kind === "export" ? s.declaration : s;
      if (d.kind === "fn") declare(scope, d.name, { kind: "fn", span: d.nameSpan, arity: d.params.length });
    }
  }

  function fnBody(fn: FnDecl, scope: Scope) {
    const inner = new Scope(scope);
    for (const p of fn.params) {
      const prev = inner.syms.get(p.name);
      if (prev) report(p.name, p.span, prev.span); else inner.syms.set(p.name, { kind: "param", span: p.span });
    }
    block(fn.body, inner, { inFunction: true, inLoop: false });
  }

  /** Analyse statements in `scope` (caller creates the scope). */
  function stmts(body: readonly Stmt[], scope: Scope, ctx: Ctx) {
    checkDuplicates(body, scope);
    collectPending(body, scope);
    hoistFunctions(body, scope);
    const deferred: FnDecl[] = [];
    for (const s of body) stmt(s, scope, ctx, deferred);
    for (const fn of deferred) fnBody(fn, scope);
  }

  function block(b: Block, scope: Scope, ctx: Ctx) { stmts(b.body, scope, ctx); }
  const child = (b: Block, scope: Scope, ctx: Ctx) => block(b, new Scope(scope), ctx);

  function stmt(s: Stmt, scope: Scope, ctx: Ctx, deferred: FnDecl[]) {
    switch (s.kind) {
      case "export": stmt(s.declaration, scope, ctx, deferred); break;
      case "fn": deferred.push(s); break; // already hoisted
      case "let": case "const":
        expr(s.init, scope);
        scope.pending.delete(s.name);
        declare(scope, s.name, { kind: s.kind, span: s.nameSpan });
        break;
      case "assign": {
        expr(s.value, scope);
        const sym = resolve(scope, s.name, s.nameSpan, "variable");
        if (sym?.kind === "const") {
          diags.push(error(Codes.AssignToConst, `cannot assign to constant '${s.name}'`, s.nameSpan));
        }
        break;
      }
      case "expr": expr(s.expr, scope); break;
      case "return":
        if (!ctx.inFunction) diags.push(warning(Codes.ReturnOutsideFunction, "'return' outside a function", s.span));
        if (s.value) expr(s.value, scope);
        break;
      case "if": {
        let cur: typeof s | Block | null = s;
        while (cur && cur.kind === "if") {
          expr(cur.test, scope);
          child(cur.consequent, scope, ctx);
          cur = cur.alternate;
        }
        if (cur) child(cur, scope, ctx);
        break;
      }
      case "while":
        expr(s.test, scope);
        child(s.body, scope, { ...ctx, inLoop: true });
        break;
      case "for": {
        const loopScope = new Scope(scope);
        if (s.init) stmt(s.init, loopScope, ctx, deferred);
        if (s.test) expr(s.test, loopScope);
        if (s.update) stmt(s.update, loopScope, ctx, deferred);
        child(s.body, loopScope, { ...ctx, inLoop: true });
        break;
      }
      case "app":
        for (const view of s.views) for (const element of view.elements) for (const arg of element.args) expr(arg, scope);
        break;
      case "break": case "continue":
        if (!ctx.inLoop) diags.push(error(Codes.BreakOutsideLoop, `'${s.kind}' is only valid inside a loop`, s.span));
        break;
      default: break; // view, import (already bundled away)
    }
  }

  stmts(program.body, new Scope(null), { inFunction: false, inLoop: false });
  return diags;
}
