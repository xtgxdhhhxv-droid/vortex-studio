/**
 * Conservative static type checks for explicitly annotated values.
 * Port of reference/python/typecheck.py. Same rules, same conservatism
 * (unknown types never cause errors), with these deliberate differences:
 *  - collects every error instead of stopping at the first;
 *  - `Any` behaves as "anything goes" (Python rejected `let x: Any = 5`);
 *  - each diagnostic has a precise span.
 * Not yet checked (documented gaps): expression statements, call arguments,
 * for-loop update clauses, values returned from un-annotated functions.
 */
import { Codes, Diagnostic, Span, error } from "../vortex-diagnostics/index.js";
import type { Block, Expr, Program, Stmt } from "../vortex-parser/index.js";

type T = string; // "Number" | "String" | "Boolean" | "Null" | "Any" | "Unknown"
const KNOWN = new Set(["Number", "String", "Boolean", "Null", "Any"]);
type Env = Map<string, T>;

export function typecheck(program: Program): Diagnostic[] {
  const diags: Diagnostic[] = [];
  const fail = (code: string, msg: string, span: Span) => diags.push(error(code, msg, span));
  const loose = (t: T) => t === "Unknown" || t === "Any";

  function infer(e: Expr, env: Env): T {
    switch (e.kind) {
      case "number": return "Number";
      case "string": return "String";
      case "bool": return "Boolean";
      case "null": return "Null";
      case "name": { const t = env.get(e.name) ?? "Unknown"; return t === "Any" ? "Unknown" : t; }
      case "call": return "Unknown";
      case "unary": {
        const t = infer(e.operand, env);
        const expected = e.op === "!" ? "Boolean" : "Number";
        if (!loose(t) && t !== expected) {
          fail(Codes.TypeMismatch, `operator ${e.op} expects ${expected}, got ${t}`, e.span);
          return "Unknown";
        }
        return expected;
      }
      case "binary": {
        const l = infer(e.left, env), r = infer(e.right, env);
        const op = e.op;
        if (["+", "-", "*", "/", "%"].includes(op)) {
          if (op === "+" && l === "String" && r === "String") return "String";
          for (const t of [l, r]) {
            if (!loose(t) && t !== "Number") {
              fail(Codes.TypeMismatch, `operator ${op} expects Number operands, got ${t}`, e.span);
              return "Unknown";
            }
          }
          return "Number";
        }
        if (["<", ">", "<=", ">=", "==", "!="].includes(op)) {
          if (l !== r && !loose(l) && !loose(r)) {
            fail(Codes.TypeMismatch, `cannot compare ${l} with ${r}`, e.span);
          }
          return "Boolean";
        }
        // && ||
        for (const t of [l, r]) {
          if (!loose(t) && t !== "Boolean") {
            fail(Codes.TypeMismatch, `operator ${op} expects Boolean operands, got ${t}`, e.span);
            return "Unknown";
          }
        }
        return "Boolean";
      }
    }
  }

  function checkAnnotation(name: string, t: string | null, span: Span, what: string): boolean {
    if (t && !KNOWN.has(t)) {
      fail(Codes.UnknownType, `${name}: unknown ${what} type ${t}`, span);
      return false;
    }
    return true;
  }

  function declare(node: Extract<Stmt, { kind: "let" | "const" }>, env: Env) {
    const actual = infer(node.init, env);
    const declared = node.annotation;
    if (declared && checkAnnotation(node.name, declared, node.nameSpan, "variable")) {
      if (declared !== "Any" && actual !== declared && actual !== "Unknown") {
        fail(Codes.TypeMismatch, `${node.name}: declared ${declared}, assigned ${actual}`, node.init.span);
      }
    }
    env.set(node.name, declared ?? actual);
  }

  function walk(body: readonly Stmt[], outer: Env, inLoop: boolean, returnType: string | null) {
    const local: Env = new Map(outer);
    const sub = (b: Block, loop = inLoop) => walk(b.body, local, loop, returnType);
    for (const n of body) {
      switch (n.kind) {
        case "export": walk([n.declaration], local, inLoop, returnType); break;
        case "let": case "const": declare(n, local); break;
        case "assign": {
          const actual = infer(n.value, local);
          const expected = local.get(n.name);
          if (expected && expected !== "Any" && actual !== expected && actual !== "Unknown") {
            fail(Codes.TypeMismatch, `${n.name}: expected ${expected}, assigned ${actual}`, n.value.span);
          }
          break;
        }
        case "fn": {
          checkAnnotation(n.name, n.returnType, n.nameSpan, "return");
          const fnEnv: Env = new Map();
          for (const p of n.params) {
            checkAnnotation(n.name, p.type, p.span, "parameter");
            fnEnv.set(p.name, p.type ?? "Unknown");
          }
          walk(n.body.body, fnEnv, false, n.returnType);
          break;
        }
        case "if": {
          let cur: typeof n | Block | null = n;
          while (cur && cur.kind === "if") {
            const ct = infer(cur.test, local);
            if (!loose(ct) && ct !== "Boolean") fail(Codes.TypeMismatch, `if condition must be Boolean, got ${ct}`, cur.test.span);
            sub(cur.consequent);
            cur = cur.alternate;
          }
          if (cur) sub(cur);
          break;
        }
        case "while": {
          const ct = infer(n.test, local);
          if (!loose(ct) && ct !== "Boolean") fail(Codes.TypeMismatch, `loop condition must be Boolean, got ${ct}`, n.test.span);
          sub(n.body, true);
          break;
        }
        case "for": {
          const ct = n.test ? infer(n.test, local) : "Boolean";
          if (n.init) walk([n.init], local, true, returnType); // scoped copy, as in the reference
          if (!loose(ct) && ct !== "Boolean") fail(Codes.TypeMismatch, `loop condition must be Boolean, got ${ct}`, n.test!.span);
          sub(n.body, true);
          break;
        }
        case "app":
          for (const view of n.views) for (const element of view.elements) for (const arg of element.args) infer(arg, local);
          break;
        case "return": {
          if (n.value && returnType) {
            const actual = infer(n.value, local);
            if (returnType !== "Any" && actual !== returnType && actual !== "Unknown" && KNOWN.has(returnType)) {
              fail(Codes.TypeMismatch, `return type mismatch: expected ${returnType}, got ${actual}`, n.value.span);
            }
          }
          break;
        }
        default: break;
      }
    }
  }

  walk(program.body, new Map(), false, null);
  return diags;
}
