/**
 * Tree-walk interpreter. Evaluates a type-checked AST by recursively
 * walking nodes, using an Environment chain for variable scoping.
 */

import type { Expr, Program, Stmt } from "./ast.ts";
import { RuntimeError } from "./errors.ts";

/** Runtime values are either integers or booleans. */
type Value = number | boolean;

/**
 * A chain of variable scopes. Each environment has an optional parent;
 * `get` and `set` walk up the chain to find bindings.
 */
export class Environment {
  private vars = new Map<string, Value>();

  constructor(private parent: Environment | null = null) {}

  /** Creates a new binding in the current scope. */
  define(name: string, value: Value): void {
    this.vars.set(name, value);
  }

  /** Updates an existing binding (walking up the chain), or defines in current scope if new. */
  set(name: string, value: Value): void {
    if (this.vars.has(name)) {
      this.vars.set(name, value);
      return;
    }
    if (this.parent) {
      this.parent.set(name, value);
      return;
    }
    this.vars.set(name, value);
  }

  /** Returns the value of a variable, walking up the scope chain. */
  get(name: string, line: number, col: number): Value {
    if (this.vars.has(name)) {
      return this.vars.get(name) as Value;
    }
    if (this.parent) {
      return this.parent.get(name, line, col);
    }
    throw new RuntimeError(line, col, `Undefined variable '${name}'`);
  }
}

/**
 * Executes a type-checked AST. Output is routed through `outputFn`
 * (defaults to console.log) so tests can capture printed values.
 */
export class Interpreter {
  outputFn: (msg: string) => void;

  constructor(outputFn?: (msg: string) => void) {
    this.outputFn = outputFn ?? console.log;
  }

  /** Executes a type-checked program. */
  run(program: Program): void {
    const env = new Environment();
    for (const stmt of program.body) {
      this.executeStmt(env, stmt);
    }
  }

  /** Dispatches a statement to its handler. */
  private executeStmt(env: Environment, stmt: Stmt): void {
    switch (stmt.kind) {
      case "Print":
        this.outputFn(String(this.evalExpr(env, stmt.expr)));
        break;
      case "Assign":
        env.set(stmt.name, this.evalExpr(env, stmt.expr));
        break;
      case "If":
        if (this.evalExpr(env, stmt.cond)) {
          this.executeStmt(env, stmt.then);
        } else if (stmt.else_) {
          this.executeStmt(env, stmt.else_);
        }
        break;
      case "While":
        while (this.evalExpr(env, stmt.cond)) {
          this.executeStmt(env, stmt.body);
        }
        break;
      case "Block": {
        const child = new Environment(env);
        for (const s of stmt.stmts) {
          this.executeStmt(child, s);
        }
        break;
      }
      default:
        throw new RuntimeError(
          stmt.line,
          stmt.col,
          `Unexpected statement kind '${stmt.kind}'`,
        );
    }
  }

  /** Evaluates an expression and returns its runtime value. */
  private evalExpr(env: Environment, expr: Expr): Value {
    switch (expr.kind) {
      case "NumberLit":
        return expr.value;
      case "BoolLit":
        return expr.value;
      case "Variable":
        return env.get(expr.name, expr.line, expr.col);
      case "Binary":
        return this.evalBinary(env, expr);
      case "Unary": {
        const val = this.evalExpr(env, expr.expr);
        if (expr.op === "-") return -(val as number);
        return !(val as boolean);
      }
      default:
        throw new RuntimeError(
          expr.line,
          expr.col,
          `Unexpected expression kind '${expr.kind}'`,
        );
    }
  }

  /** Evaluates a binary expression, with short-circuit for && and ||. */
  private evalBinary(
    env: Environment,
    expr: Extract<Expr, { kind: "Binary" }>,
  ): Value {
    // Short-circuit logical operators
    if (expr.op === "&&") {
      const left = this.evalExpr(env, expr.left) as boolean;
      if (!left) return false;
      return this.evalExpr(env, expr.right) as boolean;
    }
    if (expr.op === "||") {
      const left = this.evalExpr(env, expr.left) as boolean;
      if (left) return true;
      return this.evalExpr(env, expr.right) as boolean;
    }

    const left = this.evalExpr(env, expr.left);
    const right = this.evalExpr(env, expr.right);

    switch (expr.op) {
      case "+":
        return (left as number) + (right as number);
      case "-":
        return (left as number) - (right as number);
      case "*":
        return (left as number) * (right as number);
      case "/":
        if (right === 0) {
          throw new RuntimeError(expr.line, expr.col, "Division by zero");
        }
        return Math.trunc((left as number) / (right as number));
      case "<":
        return (left as number) < (right as number);
      case ">":
        return (left as number) > (right as number);
      case "==":
        return left === right;
      case "!=":
        return left !== right;
    }
  }
}
