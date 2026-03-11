import type {
  BinaryExpr,
  Block,
  Expr,
  FuncDecl,
  Param,
  Program,
  Stmt,
} from "./ast.ts";
import { ParseError } from "./errors.ts";
import type { Token, TokenKind } from "./lexer.ts";
import type { Type } from "./types.ts";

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

  /** Parses a list of statements until EOF or a closing brace. */
  function parseStmtList(): Stmt[] {
    const stmts: Stmt[] = [];
    while (peek().kind !== "EOF" && peek().kind !== "RBRACE") {
      stmts.push(parseStmt());
    }
    return stmts;
  }

  /** Parses a block: `{ stmt_list }`. */
  function parseBlock(): Block {
    const token = expect("LBRACE", "Expected '{'");
    const stmts = parseStmtList();
    expect("RBRACE", "Expected '}'");
    return { kind: "Block", stmts, line: token.line, col: token.col };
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

    if (token.kind === "IF") {
      advance();
      expect("LPAREN", "Expected '(' after 'if'");
      const cond = parseExpr();
      expect("RPAREN", "Expected ')' after if condition");
      const then = parseStmt();
      const else_ = match("ELSE") ? parseStmt() : null;
      return {
        kind: "If",
        cond,
        then,
        else_,
        line: token.line,
        col: token.col,
      };
    }

    if (token.kind === "WHILE") {
      advance();
      expect("LPAREN", "Expected '(' after 'while'");
      const cond = parseExpr();
      expect("RPAREN", "Expected ')' after while condition");
      const body = parseStmt();
      return { kind: "While", cond, body, line: token.line, col: token.col };
    }

    if (token.kind === "RETURN") {
      advance();
      const expr = parseExpr();
      expect("SEMI", "Expected ';' after return statement");
      return { kind: "Return", expr, line: token.line, col: token.col };
    }

    if (token.kind === "LBRACE") {
      return parseBlock();
    }

    // Expression statement (e.g., bare function call)
    const expr = parseExpr();
    expect("SEMI", "Expected ';' after expression statement");
    return { kind: "ExprStmt", expr, line: token.line, col: token.col };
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
      if (peek().kind === "LPAREN") {
        advance(); // consume '('
        const args: Expr[] = [];
        if (peek().kind !== "RPAREN") {
          args.push(parseExpr());
          while (match("COMMA")) {
            args.push(parseExpr());
          }
        }
        expect("RPAREN", "Expected ')' after arguments");
        return {
          kind: "Call",
          name: token.value,
          args,
          line: token.line,
          col: token.col,
        };
      }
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
      `Expected expression, got ${token.kind === "EOF" ? "end of input" : `'${token.value}'`}`,
    );
  }

  /** Parses a type annotation: `int` or `bool`. */
  function parseType(): Type {
    const token = peek();
    if (token.kind === "INT") {
      advance();
      return "int";
    }
    if (token.kind === "BOOL") {
      advance();
      return "bool";
    }
    throw new ParseError(
      token.line,
      token.col,
      `Expected type, got ${token.kind === "EOF" ? "end of input" : `'${token.value}'`}`,
    );
  }

  /** Parses a single function parameter: `name: type`. */
  function parseParam(): Param {
    const name = expect("IDENT", "Expected parameter name");
    expect("COLON", "Expected ':' after parameter name");
    const type = parseType();
    return { name: name.value, type, line: name.line, col: name.col };
  }

  /** Parses a function declaration: `fn name(params) -> type block`. */
  function parseFnDecl(): FuncDecl {
    const token = expect("FN", "Expected 'fn'");
    const name = expect("IDENT", "Expected function name");
    expect("LPAREN", "Expected '(' after function name");
    const params: Param[] = [];
    if (peek().kind !== "RPAREN") {
      params.push(parseParam());
      while (match("COMMA")) {
        params.push(parseParam());
      }
    }
    expect("RPAREN", "Expected ')' after parameters");
    expect("ARROW", "Expected '->' before return type");
    const returnType = parseType();
    const body = parseBlock();
    return {
      kind: "FuncDecl",
      name: name.value,
      params,
      returnType,
      body,
      line: token.line,
      col: token.col,
    };
  }

  const functions: FuncDecl[] = [];
  while (peek().kind === "FN") {
    functions.push(parseFnDecl());
  }
  const body = parseStmtList();
  expect("EOF", "Expected end of input");
  return { kind: "Program", functions, body };
}
