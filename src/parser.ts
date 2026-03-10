import type { Program } from "./ast.ts";
import type { Token } from "./lexer.ts";

/** Parses a token stream into an AST using recursive descent with precedence climbing. */
export function parse(_tokens: Token[]): Program {
  return { kind: "Program", functions: [], body: [] };
}
