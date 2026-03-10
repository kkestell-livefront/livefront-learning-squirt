import { describe, expect, test } from "bun:test";
import { LexError, ParseError } from "../src/errors.ts";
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
});
