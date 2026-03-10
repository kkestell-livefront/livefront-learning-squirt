/**
 * AST node definitions for the PL language.
 *
 * Every node carries a `kind` discriminant for exhaustive pattern matching.
 * Expression nodes include `Located` (source position) and `Typed` (resolved
 * type set during semantic analysis) mixins.
 */

import type { Type } from "./types.ts";

/** Source location attached to every node that maps back to user code. */
interface Located {
  line: number;
  col: number;
}

/** Filled in by the semantic analyzer so the interpreter knows each expr's type. */
interface Typed {
  resolvedType?: Type;
}

// ---------------------------------------------------------------------------
// Top level
// ---------------------------------------------------------------------------

/** Root of the AST. Functions are hoisted; body is the top-level statement list. */
export interface Program {
  kind: "Program";
  functions: FuncDecl[];
  body: Stmt[];
}

// ---------------------------------------------------------------------------
// Declarations
// ---------------------------------------------------------------------------

/** `fn name(params) -> returnType { body }` */
export interface FuncDecl extends Located {
  kind: "FuncDecl";
  name: string;
  params: Param[];
  returnType: Type;
  body: Block;
}

/** A single function parameter: `name: type`. */
export interface Param {
  name: string;
  type: Type;
  line: number;
  col: number;
}

// ---------------------------------------------------------------------------
// Statements
// ---------------------------------------------------------------------------

export type Stmt =
  | AssignStmt
  | PrintStmt
  | ReturnStmt
  | IfStmt
  | WhileStmt
  | ExprStmt
  | Block;

/** `name = expr;` — first assignment infers the variable's type. */
export interface AssignStmt extends Located {
  kind: "Assign";
  name: string;
  expr: Expr;
}

/** `print expr;` — evaluates expr and writes the result to output. */
export interface PrintStmt extends Located {
  kind: "Print";
  expr: Expr;
}

/** `return expr;` — exits the enclosing function with a value. */
export interface ReturnStmt extends Located {
  kind: "Return";
  expr: Expr;
}

/** `if (cond) then [else else_]` */
export interface IfStmt extends Located {
  kind: "If";
  cond: Expr;
  then: Stmt;
  else_: Stmt | null;
}

/** `while (cond) body` */
export interface WhileStmt extends Located {
  kind: "While";
  cond: Expr;
  body: Stmt;
}

/** A bare expression used as a statement, e.g. `foo(42);` */
export interface ExprStmt extends Located {
  kind: "ExprStmt";
  expr: Expr;
}

/** `{ stmts }` — introduces a new variable scope. */
export interface Block extends Located {
  kind: "Block";
  stmts: Stmt[];
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

export type Expr =
  | NumberLit
  | BoolLit
  | Variable
  | UnaryExpr
  | BinaryExpr
  | CallExpr;

/** Integer literal, e.g. `42`. */
export interface NumberLit extends Located, Typed {
  kind: "NumberLit";
  value: number;
}

/** `true` or `false`. */
export interface BoolLit extends Located, Typed {
  kind: "BoolLit";
  value: boolean;
}

/** A variable reference, e.g. `x`. */
export interface Variable extends Located, Typed {
  kind: "Variable";
  name: string;
}

/** Unary prefix operator: `-expr` or `!expr`. */
export interface UnaryExpr extends Located, Typed {
  kind: "Unary";
  op: "-" | "!";
  expr: Expr;
}

/** Binary infix operator with left and right operands. */
export interface BinaryExpr extends Located, Typed {
  kind: "Binary";
  op: "+" | "-" | "*" | "/" | "==" | "!=" | "<" | ">" | "&&" | "||";
  left: Expr;
  right: Expr;
}

/** Function call: `name(args)`. */
export interface CallExpr extends Located, Typed {
  kind: "Call";
  name: string;
  args: Expr[];
}
