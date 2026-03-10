import { describe, expect, test } from "bun:test";
import { LexError, ParseError, RuntimeError } from "../src/errors.ts";
import { run, runError } from "./helpers.ts";

describe("interpreter", () => {
  test("print 42", () => {
    expect(run("print 42;")).toEqual(["42"]);
  });

  test("print 0", () => {
    expect(run("print 0;")).toEqual(["0"]);
  });

  test("large number", () => {
    expect(run("print 999999;")).toEqual(["999999"]);
  });

  test("multiple prints", () => {
    expect(run("print 1;\nprint 2;\nprint 3;")).toEqual(["1", "2", "3"]);
  });

  test("comments are ignored", () => {
    expect(run("// comment\nprint 42;")).toEqual(["42"]);
  });

  test("unknown character produces LexError", () => {
    const err = runError("print @;");
    expect(err).toBeInstanceOf(LexError);
  });

  test("missing semicolon produces ParseError", () => {
    const err = runError("print 42");
    expect(err).toBeInstanceOf(ParseError);
  });

  test("addition", () => {
    expect(run("print 2 + 3;")).toEqual(["5"]);
  });

  test("subtraction", () => {
    expect(run("print 10 - 4;")).toEqual(["6"]);
  });

  test("multiplication", () => {
    expect(run("print 3 * 7;")).toEqual(["21"]);
  });

  test("division", () => {
    expect(run("print 100 / 5;")).toEqual(["20"]);
  });

  test("integer division truncates toward zero", () => {
    expect(run("print 7 / 2;")).toEqual(["3"]);
  });

  test("precedence: 2 + 3 * 4 = 14", () => {
    expect(run("print 2 + 3 * 4;")).toEqual(["14"]);
  });

  test("parenthesized: (2 + 3) * 4 = 20", () => {
    expect(run("print (2 + 3) * 4;")).toEqual(["20"]);
  });

  test("unary minus", () => {
    expect(run("print -5 + 8;")).toEqual(["3"]);
  });

  test("nested arithmetic", () => {
    expect(run("print (10 - 2) * (3 + 1);")).toEqual(["32"]);
  });

  test("division by zero throws RuntimeError", () => {
    const err = runError("print 10 / 0;");
    expect(err).toBeInstanceOf(RuntimeError);
  });

  test("variable assignment and retrieval", () => {
    expect(run("x = 42; print x;")).toEqual(["42"]);
  });

  test("variable reassignment", () => {
    expect(run("x = 1; x = 2; print x;")).toEqual(["2"]);
  });

  test("variable in expression", () => {
    expect(run("x = 10; print x + 5;")).toEqual(["15"]);
  });

  test("multiple variables", () => {
    expect(run("x = 3; y = 4; print x + y;")).toEqual(["7"]);
  });

  test("boolean literal true", () => {
    expect(run("print true;")).toEqual(["true"]);
  });

  test("boolean literal false", () => {
    expect(run("print false;")).toEqual(["false"]);
  });

  test("comparison <", () => {
    expect(run("print 1 < 2;")).toEqual(["true"]);
    expect(run("print 2 < 1;")).toEqual(["false"]);
  });

  test("comparison >", () => {
    expect(run("print 2 > 1;")).toEqual(["true"]);
    expect(run("print 1 > 2;")).toEqual(["false"]);
  });

  test("equality ==", () => {
    expect(run("print 1 == 1;")).toEqual(["true"]);
    expect(run("print 1 == 2;")).toEqual(["false"]);
    expect(run("print true == true;")).toEqual(["true"]);
    expect(run("print true == false;")).toEqual(["false"]);
  });

  test("inequality !=", () => {
    expect(run("print 1 != 2;")).toEqual(["true"]);
    expect(run("print 1 != 1;")).toEqual(["false"]);
  });

  test("logical && with short-circuit", () => {
    expect(run("print true && true;")).toEqual(["true"]);
    expect(run("print true && false;")).toEqual(["false"]);
    expect(run("print false && true;")).toEqual(["false"]);
  });

  test("logical || with short-circuit", () => {
    expect(run("print false || true;")).toEqual(["true"]);
    expect(run("print false || false;")).toEqual(["false"]);
    expect(run("print true || false;")).toEqual(["true"]);
  });

  test("unary !", () => {
    expect(run("print !true;")).toEqual(["false"]);
    expect(run("print !false;")).toEqual(["true"]);
  });

  test("boolean variable", () => {
    expect(run("x = true; print x;")).toEqual(["true"]);
  });

  test("complex boolean expression", () => {
    expect(run("x = 4; print (x / 2) * 2 == x;")).toEqual(["true"]);
  });
});
