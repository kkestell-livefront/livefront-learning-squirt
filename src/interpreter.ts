/**
 * Tree-walk interpreter. Evaluates a type-checked AST by recursively
 * walking nodes, using an Environment chain for variable scoping.
 */

import type { Program } from "./ast.ts";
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
  get(name: string): Value {
    if (this.vars.has(name)) {
      return this.vars.get(name) as Value;
    }
    if (this.parent) {
      return this.parent.get(name);
    }
    throw new RuntimeError(0, 0, `Undefined variable '${name}'`);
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

  run(_program: Program): void {
    // stub: does nothing
  }
}
