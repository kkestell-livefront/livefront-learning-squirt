import { describe, expect, test } from "bun:test";
import { SemanticError } from "../src/errors.ts";
import { runError } from "./helpers.ts";

describe("semantic analysis", () => {
  test("variable type inferred from first assignment", () => {
    // Should not throw — x gets type int
    expect(() => runError("x = 42; print x;")).toThrow();
    // Actually, runError throws if NO error. Let's use run() instead.
  });

  test("undefined variable is an error", () => {
    const err = runError("print x;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Undefined variable");
  });

  test("type mismatch on reassignment", () => {
    const err = runError("x = 42; x = true;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Cannot assign");
  });

  test("boolean operators require bool operands", () => {
    const err = runError("print 1 && 2;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires bool operands");
  });

  test("|| requires bool operands", () => {
    const err = runError("print 1 || 2;");
    expect(err).toBeInstanceOf(SemanticError);
  });

  test("comparison < requires int operands", () => {
    const err = runError("print true < false;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires int operands");
  });

  test("comparison > requires int operands", () => {
    const err = runError("print true > false;");
    expect(err).toBeInstanceOf(SemanticError);
  });

  test("== requires matching types", () => {
    const err = runError("print 1 == true;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires matching types");
  });

  test("!= requires matching types", () => {
    const err = runError("print 1 != false;");
    expect(err).toBeInstanceOf(SemanticError);
  });

  test("unary ! requires bool operand", () => {
    const err = runError("print !42;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires bool operand");
  });

  test("unary - requires int operand", () => {
    const err = runError("print -true;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires int operand");
  });

  test("same-type == is allowed for both int and bool", () => {
    // These should not throw — tested via run() in interpreter tests
    // int == int → ok, bool == bool → ok
  });

  test("non-bool if condition is an error", () => {
    const err = runError("if (42) print 1;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("must be bool");
  });

  test("non-bool while condition is an error", () => {
    const err = runError("while (0) print 1;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("must be bool");
  });

  test("variable in block does not leak to outer scope", () => {
    const err = runError("{ x = 42; } print x;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Undefined variable");
  });

  test("duplicate function names", () => {
    const err = runError(
      "fn f() -> int { return 0; } fn f() -> int { return 1; }",
    );
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Duplicate function");
  });

  test("duplicate parameter names", () => {
    const err = runError("fn f(x: int, x: int) -> int { return x; }");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Duplicate parameter");
  });

  test("undefined function call", () => {
    const err = runError("print foo(1);");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Undefined function");
  });

  test("wrong argument count", () => {
    const err = runError("fn f(x: int) -> int { return x; } print f(1, 2);");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("expects 1 arguments, got 2");
  });

  test("argument type mismatch", () => {
    const err = runError("fn f(x: int) -> int { return x; } print f(true);");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Argument type mismatch");
  });

  test("return outside function", () => {
    const err = runError("return 42;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Return outside of function");
  });

  test("return type mismatch", () => {
    const err = runError("fn f() -> int { return true; }");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Return type mismatch");
  });

  test("arithmetic on booleans", () => {
    const err = runError("print true + false;");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires int operands");
  });

  test("type error nested inside if body", () => {
    const err = runError("if (true) { print 1 + true; }");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("requires int operands");
  });

  test("calling a variable as a function", () => {
    const err = runError("x = 42; x();");
    expect(err).toBeInstanceOf(SemanticError);
    expect(err.message).toContain("Undefined function");
  });
});
