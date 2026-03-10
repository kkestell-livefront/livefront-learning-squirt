import { describe, expect, test } from "bun:test";
import type { NumberLit, PrintStmt } from "../src/ast.ts";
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
});
