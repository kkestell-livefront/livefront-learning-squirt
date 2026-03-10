import type { Expr, Program, Stmt } from "./ast.ts";
import { ParseError } from "./errors.ts";
import type { Token, TokenKind } from "./lexer.ts";

/** Parses a token stream into an AST using recursive descent with precedence climbing. */
export function parse(tokens: Token[]): Program {
  let current = 0;

  /** Returns the current token without consuming it. */
  function peek(): Token {
    return tokens[current] as Token;
  }

  /** Consumes and returns the current token. */
  function advance(): Token {
    const token = tokens[current] as Token;
    current++;
    return token;
  }

  /** Consumes the current token if it matches, otherwise throws a ParseError. */
  function expect(kind: TokenKind, message: string): Token {
    const token = peek();
    if (token.kind !== kind) {
      throw new ParseError(token.line, token.col, message);
    }
    return advance();
  }

  /** Consumes the current token if it matches the given kind. Returns true if consumed. */
  function match(kind: TokenKind): boolean {
    if (peek().kind === kind) {
      advance();
      return true;
    }
    return false;
  }

  /** Parses a list of statements until EOF (or a closing brace in future phases). */
  function parseStmtList(): Stmt[] {
    const stmts: Stmt[] = [];
    while (peek().kind !== "EOF") {
      stmts.push(parseStmt());
    }
    return stmts;
  }

  /** Parses a single statement. */
  function parseStmt(): Stmt {
    const token = peek();

    if (token.kind === "PRINT") {
      advance();
      const expr = parseExpr();
      expect("SEMI", "Expected ';' after print statement");
      return { kind: "Print", expr, line: token.line, col: token.col };
    }

    throw new ParseError(
      token.line,
      token.col,
      `Unexpected token '${token.value}'`,
    );
  }

  /** Parses an expression. Delegates to parsePrimary for now; grows with precedence climbing. */
  function parseExpr(): Expr {
    return parsePrimary();
  }

  /** Parses a primary (atomic) expression. */
  function parsePrimary(): Expr {
    const token = peek();

    if (token.kind === "NUMBER") {
      advance();
      return {
        kind: "NumberLit",
        value: Number(token.value),
        line: token.line,
        col: token.col,
      };
    }

    throw new ParseError(
      token.line,
      token.col,
      `Expected expression, got '${token.value}'`,
    );
  }

  // Suppress unused variable warnings for helpers used in future phases
  void match;

  const body = parseStmtList();
  expect("EOF", "Expected end of input");
  return { kind: "Program", functions: [], body };
}
