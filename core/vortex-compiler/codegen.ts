/** JavaScript backend. Output format matches reference/python/compiler.py exactly. */
import { APP_RUNTIME_PRELUDE, RUNTIME_PRELUDE } from "../vortex-runtime/index.js";
import type { Block, Expr, IfStmt, Program, Stmt } from "../vortex-parser/index.js";

const jsString = (s: string) => JSON.stringify(s);

class Codegen {
  private indent = 0;
  private lines: string[] = [];

  private emit(text = "") { this.lines.push("    ".repeat(this.indent) + text); }

  private expr(n: Expr): string {
    switch (n.kind) {
      case "number": return n.value;
      case "string": return jsString(n.value);
      case "bool": return n.value ? "true" : "false";
      case "null": return "null";
      case "name": return n.name;
      case "unary": return `(${n.op}${this.expr(n.operand)})`;
      case "binary": return `(${this.expr(n.left)} ${n.op} ${this.expr(n.right)})`;
      case "call": {
        const args = n.args.map((a) => this.expr(a)).join(", ");
        if (n.callee === "print") return `__v_print(${args})`;
        if (n.callee === "html") return `__v_html(${args})`;
        return `${n.callee}(${args})`;
      }
    }
  }

  private blockBody(b: Block) { for (const s of b.body) this.stmt(s); }

  private ifChain(n: IfStmt, prefix: string) {
    this.emit(`${prefix}if (${this.expr(n.test)}) {`);
    this.indent++; this.blockBody(n.consequent); this.indent--;
    if (n.alternate) {
      if (n.alternate.kind === "if") {
        this.ifChain(n.alternate, "} else ");
        return;
      }
      this.emit("} else {");
      this.indent++; this.blockBody(n.alternate); this.indent--;
    }
    this.emit("}");
  }

  stmt(n: Stmt) {
    switch (n.kind) {
      case "let": case "const":
        this.emit(`${n.kind} ${n.name} = ${this.expr(n.init)};`); break;
      case "fn":
        this.emit(`function ${n.name}(${n.params.map((p) => p.name).join(", ")}) {`);
        this.indent++; this.blockBody(n.body); this.indent--;
        this.emit("}"); break;
      case "return":
        this.emit("return" + (n.value ? " " + this.expr(n.value) : "") + ";"); break;
      case "assign": this.emit(`${n.name} = ${this.expr(n.value)};`); break;
      case "expr": this.emit(this.expr(n.expr) + ";"); break;
      case "if": this.ifChain(n, ""); break;
      case "while":
        this.emit(`while (${this.expr(n.test)}) {`);
        this.indent++; this.blockBody(n.body); this.indent--;
        this.emit("}"); break;
      case "for": {
        const inline = (s: typeof n.init | typeof n.update) => {
          if (!s) return "";
          if (s.kind === "assign") return `${s.name} = ${this.expr(s.value)}`;
          return `${s.kind} ${s.name} = ${this.expr(s.init)}`;
        };
        this.emit(`for (${inline(n.init)}; ${n.test ? this.expr(n.test) : ""}; ${inline(n.update)}) {`);
        this.indent++; this.blockBody(n.body); this.indent--;
        this.emit("}"); break;
      }
      case "break": this.emit("break;"); break;
      case "continue": this.emit("continue;"); break;
      case "view": this.emit(`__v_html(${jsString(n.html)});`); break;
      case "app": {
        // Build a JS expression explicitly so Vortex expressions remain executable.
        const viewCode = `[${n.views.map((v) => `{name:${jsString(v.name)},elements:[${v.elements.map((el) => `{component:${jsString(el.component)},args:[${el.args.map((a) => this.expr(a)).join(",")}]}`).join(",")}]}`).join(",")}]`;
        this.emit(`__v_mountApp(${jsString(n.name)}, ${viewCode});`);
        break;
      }
      case "export": this.stmt(n.declaration); break;
      case "import": throw new Error("unresolved import; bundle with compileProject()");
    }
  }

  program(p: Program, invokeMain: boolean): string {
    for (const l of RUNTIME_PRELUDE) this.emit(l);
    if (p.body.some((s) => s.kind === "app")) for (const l of APP_RUNTIME_PRELUDE) this.emit(l);
    for (const s of p.body) this.stmt(s);
    if (invokeMain) this.emit("if (typeof main === 'function') main();");
    return this.lines.join("\n") + "\n";
  }
}

export function generateJs(program: Program, invokeMain = true): string {
  return new Codegen().program(program, invokeMain);
}
