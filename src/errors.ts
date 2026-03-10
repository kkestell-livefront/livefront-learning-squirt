/** Thrown when the lexer encounters an invalid character or malformed token. */
export class LexError extends Error {
  constructor(
    public readonly line: number,
    public readonly col: number,
    message: string,
  ) {
    super(`[Lex] Error at ${line}:${col}: ${message}`);
    this.name = "LexError";
  }
}

/** Thrown when the parser encounters unexpected tokens or malformed syntax. */
export class ParseError extends Error {
  constructor(
    public readonly line: number,
    public readonly col: number,
    message: string,
  ) {
    super(`[Parse] Error at ${line}:${col}: ${message}`);
    this.name = "ParseError";
  }
}

/** Thrown when semantic analysis detects a type mismatch or undeclared variable. */
export class SemanticError extends Error {
  constructor(
    public readonly line: number,
    public readonly col: number,
    message: string,
  ) {
    super(`[Semantic] Error at ${line}:${col}: ${message}`);
    this.name = "SemanticError";
  }
}

/** Thrown at runtime for errors like division by zero or undefined variables. */
export class RuntimeError extends Error {
  constructor(
    public readonly line: number,
    public readonly col: number,
    message: string,
  ) {
    super(`[Runtime] Error at ${line}:${col}: ${message}`);
    this.name = "RuntimeError";
  }
}
