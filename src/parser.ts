import type { BinaryExpr, Expr, Program, Stmt } from "./ast.ts";
import { ParseError } from "./errors.ts";
import type { Token, TokenKind } from "./lexer.ts";

/** Operator precedence and associativity for binary operators. */
const PREC_TABLE = new Map<TokenKind, { prec: number; assoc: "left" }>([
  ["OR", { prec: 1, assoc: "left" }],
  ["AND", { prec: 2, assoc: "left" }],
  ["EQEQ", { prec: 3, assoc: "left" }],
  ["NEQ", { prec: 3, assoc: "left" }],
  ["LT", { prec: 4, assoc: "left" }],
  ["GT", { prec: 4, assoc: "left" }],
  ["PLUS", { prec: 5, assoc: "left" }],
  ["MINUS", { prec: 5, assoc: "left" }],
  ["STAR", { prec: 6, assoc: "left" }],
  ["SLASH", { prec: 6, assoc: "left" }],
]);

/** Maps token kinds to their corresponding binary operator strings. */
const TOKEN_TO_BINOP = new Map<TokenKind, BinaryExpr["op"]>([
  ["OR", "||"],
  ["AND", "&&"],
  ["EQEQ", "=="],
  ["NEQ", "!="],
  ["LT", "<"],
  ["GT", ">"],
  ["PLUS", "+"],
  ["MINUS", "-"],
  ["STAR", "*"],
  ["SLASH", "/"],
]);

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

    if (token.kind === "IDENT" && tokens[current + 1]?.kind === "ASSIGN") {
      const name = advance();
      advance(); // consume '='
      const expr = parseExpr();
      expect("SEMI", "Expected ';' after assignment");
      return {
        kind: "Assign",
        name: name.value,
        expr,
        line: name.line,
        col: name.col,
      };
    }

    throw new ParseError(
      token.line,
      token.col,
      `Unexpected token '${token.value}'`,
    );
  }

  /** Parses an expression using precedence climbing. */
  function parseExpr(minPrec = 0): Expr {
    let left = parseUnary();

    while (true) {
      const token = peek();
      const info = PREC_TABLE.get(token.kind);
      if (!info || info.prec < minPrec) break;

      advance();
      const nextMinPrec = info.assoc === "left" ? info.prec + 1 : info.prec;
      const right = parseExpr(nextMinPrec);
      const op = TOKEN_TO_BINOP.get(token.kind) as BinaryExpr["op"];

      left = {
        kind: "Binary",
        op,
        left,
        right,
        line: left.line,
        col: left.col,
      };
    }

    return left;
  }

  /** Parses a unary prefix expression (`-` or `!`). */
  function parseUnary(): Expr {
    const token = peek();
    if (token.kind === "MINUS") {
      advance();
      const expr = parseUnary();
      return { kind: "Unary", op: "-", expr, line: token.line, col: token.col };
    }
    if (token.kind === "BANG") {
      advance();
      const expr = parseUnary();
      return { kind: "Unary", op: "!", expr, line: token.line, col: token.col };
    }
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

    if (token.kind === "TRUE" || token.kind === "FALSE") {
      advance();
      return {
        kind: "BoolLit",
        value: token.kind === "TRUE",
        line: token.line,
        col: token.col,
      };
    }

    if (token.kind === "IDENT") {
      advance();
      return {
        kind: "Variable",
        name: token.value,
        line: token.line,
        col: token.col,
      };
    }

    if (token.kind === "LPAREN") {
      advance();
      const expr = parseExpr();
      expect("RPAREN", "Expected ')' after expression");
      return expr;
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
