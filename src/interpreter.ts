/**
 * Tree-walk interpreter. Evaluates a type-checked AST by recursively
 * walking nodes, using an Environment chain for variable scoping.
 */

import type { Expr, FuncDecl, Program, Stmt } from "./ast.ts";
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

/** Control flow signal for returning from functions. Not an Error. */
class ReturnSignal {
  constructor(public value: Value) {}
}

/**
 * Executes a type-checked AST. Output is routed through `outputFn`
 * (defaults to console.log) so tests can capture printed values.
 */
export class Interpreter {
  outputFn: (msg: string) => void;
  private functions = new Map<string, FuncDecl>();
  private globalEnv = new Environment();

  constructor(outputFn?: (msg: string) => void) {
    this.outputFn = outputFn ?? console.log;
  }

  /** Executes a type-checked program. */
  run(program: Program): void {
    this.globalEnv = new Environment();
    this.functions = new Map();
    for (const fn of program.functions) {
      this.functions.set(fn.name, fn);
    }
    for (const stmt of program.body) {
      this.executeStmt(this.globalEnv, stmt);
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
      case "Return":
        throw new ReturnSignal(this.evalExpr(env, stmt.expr));
      case "ExprStmt":
        this.evalExpr(env, stmt.expr);
        break;
      case "Block": {
        const child = new Environment(env);
        for (const s of stmt.stmts) {
          this.executeStmt(child, s);
        }
        break;
      }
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
      case "Call":
        return this.callFunction(env, expr);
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

  /** Calls a function: creates a new environment, binds args, executes body. */
  private callFunction(
    env: Environment,
    expr: Extract<Expr, { kind: "Call" }>,
  ): Value {
    const fn = this.functions.get(expr.name) as FuncDecl;
    const args = expr.args.map((a) => this.evalExpr(env, a));
    const fnEnv = new Environment(this.globalEnv);
    for (let i = 0; i < fn.params.length; i++) {
      const param = fn.params[i] as { name: string };
      fnEnv.define(param.name, args[i] as Value);
    }
    try {
      this.executeStmt(fnEnv, fn.body);
    } catch (e) {
      if (e instanceof ReturnSignal) {
        return e.value;
      }
      throw e;
    }
    // If function falls through without return, return 0/false as default
    return fn.returnType === "int" ? 0 : false;
  }
}
