import type { Span } from "../vortex-diagnostics/index.js";

/** Typed AST. Every node carries a source span (the Python AST had none). */
interface Base { span: Span }

export type Expr = NumberLit | StringLit | BoolLit | NullLit | NameRef | Unary | Binary | Call;

export interface NumberLit extends Base { kind: "number"; value: string }
export interface StringLit extends Base { kind: "string"; value: string }
export interface BoolLit extends Base { kind: "bool"; value: boolean }
export interface NullLit extends Base { kind: "null" }
export interface NameRef extends Base { kind: "name"; name: string }
export interface Unary extends Base { kind: "unary"; op: string; operand: Expr }
export interface Binary extends Base { kind: "binary"; op: string; left: Expr; right: Expr }
export interface Call extends Base { kind: "call"; callee: string; calleeSpan: Span; args: Expr[] }

export interface Param { name: string; type: string | null; span: Span }

export type Stmt =
  | ImportStmt | ExportStmt | FnDecl | VarDecl | ReturnStmt | AssignStmt
  | ExprStmt | IfStmt | WhileStmt | ForStmt | BreakStmt | ContinueStmt | ViewStmt | AppStmt;

export interface ImportStmt extends Base { kind: "import"; path: string }
export interface ExportStmt extends Base { kind: "export"; declaration: FnDecl | VarDecl }
export interface FnDecl extends Base {
  kind: "fn"; name: string; nameSpan: Span; params: Param[];
  returnType: string | null; body: Block;
}
export interface VarDecl extends Base {
  kind: "let" | "const"; name: string; nameSpan: Span;
  annotation: string | null; init: Expr;
}
export interface ReturnStmt extends Base { kind: "return"; value: Expr | null }
export interface AssignStmt extends Base { kind: "assign"; name: string; nameSpan: Span; value: Expr }
export interface ExprStmt extends Base { kind: "expr"; expr: Expr }
/** `alternate` is a Block, or an IfStmt for `else if` (a Stage 3 extension). */
export interface IfStmt extends Base { kind: "if"; test: Expr; consequent: Block; alternate: Block | IfStmt | null }
export interface WhileStmt extends Base { kind: "while"; test: Expr; body: Block }
export interface ForStmt extends Base {
  kind: "for"; init: VarDecl | AssignStmt | null; test: Expr | null;
  update: AssignStmt | null; body: Block;
}
export interface BreakStmt extends Base { kind: "break" }
export interface ContinueStmt extends Base { kind: "continue" }
export interface ViewStmt extends Base { kind: "view"; html: string }
export interface UiElement { component: string; args: Expr[]; span: Span }
export interface ViewDecl { name: string; nameSpan: Span; elements: UiElement[]; span: Span }
export interface AppStmt extends Base { kind: "app"; name: string; nameSpan: Span; views: ViewDecl[] }

export interface Block extends Base { kind: "block"; body: Stmt[] }
export interface Program { kind: "program"; file: string; body: Stmt[] }
