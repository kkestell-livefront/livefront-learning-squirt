import { describe, expect, test } from "bun:test";
import type {
  BinaryExpr,
  NumberLit,
  PrintStmt,
  UnaryExpr,
} from "../src/ast.ts";
import { ParseError } from "../src/errors.ts";
import { tokenize } from "../src/lexer.ts";
import { parse } from "../src/parser.ts";

function parseSource(source: string) {
  return parse(tokenize(source));
}

describe("parse", () => {
  test("empty program", () => {
    const ast = parseSource("");
    expect(ast).toEqual({ kind: "Program", functions: [], body: [] });
  });

  test("single print statement", () => {
    const ast = parseSource("print 42;");
    expect(ast.body).toHaveLength(1);
    const stmt = ast.body[0] as PrintStmt;
    expect(stmt.kind).toBe("Print");
    expect(stmt.expr.kind).toBe("NumberLit");
    expect((stmt.expr as NumberLit).value).toBe(42);
  });

  test("NumberLit value is a number, not a string", () => {
    const ast = parseSource("print 42;");
    const stmt = ast.body[0] as PrintStmt;
    const lit = stmt.expr as NumberLit;
    expect(typeof lit.value).toBe("number");
    expect(lit.value).toBe(42);
  });

  test("multiple print statements", () => {
    const ast = parseSource("print 1;\nprint 2;\nprint 3;");
    expect(ast.body).toHaveLength(3);
    for (const stmt of ast.body) {
      expect(stmt.kind).toBe("Print");
    }
  });

  test("source positions are preserved", () => {
    const ast = parseSource("print 42;");
    const stmt = ast.body[0] as PrintStmt;
    expect(stmt.line).toBe(1);
    expect(stmt.col).toBe(1);
    const lit = stmt.expr as NumberLit;
    expect(lit.line).toBe(1);
    expect(lit.col).toBe(7);
  });

  test("missing semicolon throws ParseError", () => {
    expect(() => parseSource("print 42")).toThrow(ParseError);
  });

  test("missing expression throws ParseError", () => {
    expect(() => parseSource("print ;")).toThrow(ParseError);
  });

  test("unexpected token at top level throws ParseError", () => {
    expect(() => parseSource("42;")).toThrow(ParseError);
  });

  test("precedence: 1 + 2 * 3 parses as 1 + (2 * 3)", () => {
    const ast = parseSource("print 1 + 2 * 3;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as BinaryExpr;
    expect(expr.kind).toBe("Binary");
    expect(expr.op).toBe("+");
    expect((expr.left as NumberLit).value).toBe(1);
    const right = expr.right as BinaryExpr;
    expect(right.op).toBe("*");
    expect((right.left as NumberLit).value).toBe(2);
    expect((right.right as NumberLit).value).toBe(3);
  });

  test("parenthesized expression overrides precedence", () => {
    const ast = parseSource("print (1 + 2) * 3;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as BinaryExpr;
    expect(expr.op).toBe("*");
    expect((expr.left as BinaryExpr).op).toBe("+");
  });

  test("unary minus", () => {
    const ast = parseSource("print -5;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as UnaryExpr;
    expect(expr.kind).toBe("Unary");
    expect(expr.op).toBe("-");
    expect((expr.expr as NumberLit).value).toBe(5);
  });

  test("left associativity: 10 - 3 - 2 parses as (10 - 3) - 2", () => {
    const ast = parseSource("print 10 - 3 - 2;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as BinaryExpr;
    expect(expr.op).toBe("-");
    expect(expr.left.kind).toBe("Binary");
    expect((expr.left as BinaryExpr).op).toBe("-");
    expect((expr.right as NumberLit).value).toBe(2);
  });

  test("missing closing paren throws ParseError", () => {
    expect(() => parseSource("print (1 + 2;")).toThrow(ParseError);
  });
});
