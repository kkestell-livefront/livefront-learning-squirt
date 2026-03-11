import { describe, expect, test } from "bun:test";
import type {
  AssignStmt,
  BinaryExpr,
  Block,
  BoolLit,
  CallExpr,
  ExprStmt,
  FuncDecl,
  IfStmt,
  NumberLit,
  PrintStmt,
  ReturnStmt,
  UnaryExpr,
  Variable,
  WhileStmt,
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

  test("expression statement parses as ExprStmt", () => {
    const ast = parseSource("42;");
    expect(ast.body[0]?.kind).toBe("ExprStmt");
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

  test("assignment statement", () => {
    const ast = parseSource("x = 42;");
    expect(ast.body).toHaveLength(1);
    const stmt = ast.body[0] as AssignStmt;
    expect(stmt.kind).toBe("Assign");
    expect(stmt.name).toBe("x");
    expect((stmt.expr as NumberLit).value).toBe(42);
  });

  test("boolean literal true", () => {
    const ast = parseSource("print true;");
    const stmt = ast.body[0] as PrintStmt;
    const lit = stmt.expr as BoolLit;
    expect(lit.kind).toBe("BoolLit");
    expect(lit.value).toBe(true);
  });

  test("boolean literal false", () => {
    const ast = parseSource("print false;");
    const stmt = ast.body[0] as PrintStmt;
    const lit = stmt.expr as BoolLit;
    expect(lit.kind).toBe("BoolLit");
    expect(lit.value).toBe(false);
  });

  test("variable reference in expression", () => {
    const ast = parseSource("print x;");
    const stmt = ast.body[0] as PrintStmt;
    const v = stmt.expr as Variable;
    expect(v.kind).toBe("Variable");
    expect(v.name).toBe("x");
  });

  test("unary not", () => {
    const ast = parseSource("print !true;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as UnaryExpr;
    expect(expr.kind).toBe("Unary");
    expect(expr.op).toBe("!");
    expect((expr.expr as BoolLit).value).toBe(true);
  });

  test("full precedence: 1 + 2 == 3 && true || false", () => {
    const ast = parseSource("print 1 + 2 == 3 && true || false;");
    const stmt = ast.body[0] as PrintStmt;
    // Should parse as: ((((1+2) == 3) && true) || false)
    const or = stmt.expr as BinaryExpr;
    expect(or.op).toBe("||");
    const and = or.left as BinaryExpr;
    expect(and.op).toBe("&&");
    const eq = and.left as BinaryExpr;
    expect(eq.op).toBe("==");
    const add = eq.left as BinaryExpr;
    expect(add.op).toBe("+");
  });

  test("comparison operators", () => {
    const ast = parseSource("print 1 < 2;");
    const stmt = ast.body[0] as PrintStmt;
    const expr = stmt.expr as BinaryExpr;
    expect(expr.op).toBe("<");
  });

  test("assignment with expression", () => {
    const ast = parseSource("x = 1 + 2 == 3;");
    const stmt = ast.body[0] as AssignStmt;
    expect(stmt.kind).toBe("Assign");
    expect((stmt.expr as BinaryExpr).op).toBe("==");
  });

  test("if statement without else", () => {
    const ast = parseSource("if (true) print 1;");
    expect(ast.body).toHaveLength(1);
    const stmt = ast.body[0] as IfStmt;
    expect(stmt.kind).toBe("If");
    expect(stmt.cond.kind).toBe("BoolLit");
    expect(stmt.then.kind).toBe("Print");
    expect(stmt.else_).toBeNull();
  });

  test("if/else statement", () => {
    const ast = parseSource("if (true) print 1; else print 2;");
    const stmt = ast.body[0] as IfStmt;
    expect(stmt.kind).toBe("If");
    expect(stmt.then.kind).toBe("Print");
    expect(stmt.else_).not.toBeNull();
    expect(stmt.else_?.kind).toBe("Print");
  });

  test("while statement", () => {
    const ast = parseSource("while (true) print 1;");
    const stmt = ast.body[0] as WhileStmt;
    expect(stmt.kind).toBe("While");
    expect(stmt.cond.kind).toBe("BoolLit");
    expect(stmt.body.kind).toBe("Print");
  });

  test("block statement", () => {
    const ast = parseSource("{ print 1; print 2; }");
    const stmt = ast.body[0] as Block;
    expect(stmt.kind).toBe("Block");
    expect(stmt.stmts).toHaveLength(2);
  });

  test("nested blocks", () => {
    const ast = parseSource("{ { print 1; } }");
    const outer = ast.body[0] as Block;
    expect(outer.stmts).toHaveLength(1);
    const inner = outer.stmts[0] as Block;
    expect(inner.kind).toBe("Block");
  });

  test("if with block body", () => {
    const ast = parseSource("if (true) { print 1; print 2; }");
    const stmt = ast.body[0] as IfStmt;
    expect(stmt.then.kind).toBe("Block");
  });

  test("dangling else binds to nearest if", () => {
    const ast = parseSource("if (true) if (false) print 1; else print 2;");
    const outer = ast.body[0] as IfStmt;
    expect(outer.else_).toBeNull();
    const inner = outer.then as IfStmt;
    expect(inner.else_).not.toBeNull();
  });

  test("missing '(' after if throws ParseError", () => {
    expect(() => parseSource("if true) print 1;")).toThrow(ParseError);
  });

  test("missing ')' after if condition throws ParseError", () => {
    expect(() => parseSource("if (true print 1;")).toThrow(ParseError);
  });

  test("function declaration", () => {
    const ast = parseSource("fn add(a: int, b: int) -> int { return a + b; }");
    expect(ast.functions).toHaveLength(1);
    const fn = ast.functions[0] as FuncDecl;
    expect(fn.kind).toBe("FuncDecl");
    expect(fn.name).toBe("add");
    expect(fn.params).toHaveLength(2);
    expect(fn.params[0]).toMatchObject({ name: "a", type: "int" });
    expect(fn.params[1]).toMatchObject({ name: "b", type: "int" });
    expect(fn.returnType).toBe("int");
    expect(fn.body.stmts).toHaveLength(1);
  });

  test("function with no parameters", () => {
    const ast = parseSource("fn zero() -> int { return 0; }");
    const fn = ast.functions[0] as FuncDecl;
    expect(fn.params).toHaveLength(0);
  });

  test("return statement", () => {
    const ast = parseSource("fn f() -> int { return 42; }");
    const fn = ast.functions[0] as FuncDecl;
    const ret = fn.body.stmts[0] as ReturnStmt;
    expect(ret.kind).toBe("Return");
    expect((ret.expr as NumberLit).value).toBe(42);
  });

  test("call expression", () => {
    const ast = parseSource("fn f(x: int) -> int { return x; } print f(42);");
    const stmt = ast.body[0] as PrintStmt;
    const call = stmt.expr as CallExpr;
    expect(call.kind).toBe("Call");
    expect(call.name).toBe("f");
    expect(call.args).toHaveLength(1);
    expect((call.args[0] as NumberLit).value).toBe(42);
  });

  test("call with no arguments", () => {
    const ast = parseSource("fn f() -> int { return 0; } print f();");
    const stmt = ast.body[0] as PrintStmt;
    const call = stmt.expr as CallExpr;
    expect(call.args).toHaveLength(0);
  });

  test("call with multiple arguments", () => {
    const ast = parseSource(
      "fn f(a: int, b: int) -> int { return a; } print f(1, 2);",
    );
    const stmt = ast.body[0] as PrintStmt;
    const call = stmt.expr as CallExpr;
    expect(call.args).toHaveLength(2);
  });

  test("expression statement (bare function call)", () => {
    const ast = parseSource("fn f() -> int { return 0; } f();");
    const stmt = ast.body[0] as ExprStmt;
    expect(stmt.kind).toBe("ExprStmt");
    expect(stmt.expr.kind).toBe("Call");
  });

  test("functions must come before statements", () => {
    expect(() => parseSource("print 1; fn f() -> int { return 0; }")).toThrow(
      ParseError,
    );
  });

  test("missing arrow in fn decl throws ParseError", () => {
    expect(() => parseSource("fn f() int { return 0; }")).toThrow(ParseError);
  });

  test("missing closing brace throws ParseError", () => {
    expect(() => parseSource("{ print 1;")).toThrow(ParseError);
  });

  test("EOF mid-expression throws ParseError", () => {
    expect(() => parseSource("print 1 +")).toThrow(ParseError);
  });

  test("empty function body parses OK", () => {
    const ast = parseSource("fn f() -> int { }");
    const fn = ast.functions[0] as FuncDecl;
    expect(fn.body.stmts).toHaveLength(0);
  });

  test("missing semicolon after assignment throws ParseError", () => {
    expect(() => parseSource("x = 42")).toThrow(ParseError);
  });

  test("unterminated paren throws ParseError", () => {
    expect(() => parseSource("print (1 + 2")).toThrow(ParseError);
  });
});
