/**
 * Symbol table used during semantic analysis to track variable types and
 * function signatures. Scopes are pushed/popped as the analyzer enters and
 * exits blocks; variable lookup walks from innermost scope outward.
 */

import type { Type } from "./types.ts";

/** Describes a function's parameter list and return type. */
export interface FuncSig {
  params: { name: string; type: Type }[];
  returnType: Type;
}

/** A single lexical scope mapping variable names to their inferred types. */
export class Scope {
  private vars = new Map<string, Type>();

  define(name: string, type: Type): void {
    this.vars.set(name, type);
  }

  lookup(name: string): Type | undefined {
    return this.vars.get(name);
  }
}

/** Manages a stack of scopes and a registry of function signatures. */
export class SymbolTable {
  private functions = new Map<string, FuncSig>();
  private scopes: Scope[] = [];

  defineFunc(name: string, sig: FuncSig): void {
    this.functions.set(name, sig);
  }

  lookupFunc(name: string): FuncSig | undefined {
    return this.functions.get(name);
  }

  pushScope(): void {
    this.scopes.push(new Scope());
  }

  popScope(): void {
    this.scopes.pop();
  }

  defineVar(name: string, type: Type): void {
    const scope = this.scopes[this.scopes.length - 1];
    if (!scope) {
      throw new Error("No active scope");
    }
    scope.define(name, type);
  }

  /** Walks the scope stack from innermost to outermost. */
  lookupVar(name: string): Type | undefined {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const type = this.scopes[i]?.lookup(name);
      if (type !== undefined) {
        return type;
      }
    }
    return undefined;
  }
}
