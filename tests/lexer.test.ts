import { describe, expect, test } from "bun:test";
import { LexError } from "../src/errors.ts";
import { type Token, tokenize } from "../src/lexer.ts";

/** Returns just the kinds from a token array. */
function kinds(tokens: Token[]): string[] {
  return tokens.map((t) => t.kind);
}

/** Returns the first token from the source. */
function first(source: string): Token {
  return tokenize(source)[0] as Token;
}

describe("tokenize", () => {
  test("empty string produces only EOF", () => {
    expect(kinds(tokenize(""))).toEqual(["EOF"]);
  });

  test("whitespace only produces only EOF", () => {
    expect(kinds(tokenize("  \t\n\r\n  "))).toEqual(["EOF"]);
  });

  test("single number", () => {
    const tok = first("42");
    expect(tok.kind).toBe("NUMBER");
    expect(tok.value).toBe("42");
  });

  test("zero", () => {
    expect(first("0").value).toBe("0");
  });

  test("multi-digit number", () => {
    expect(first("12345").value).toBe("12345");
  });

  test("semicolon", () => {
    expect(kinds(tokenize(";"))).toEqual(["SEMI", "EOF"]);
  });

  test("all keywords", () => {
    const kws = [
      ["true", "TRUE"],
      ["false", "FALSE"],
      ["int", "INT"],
      ["bool", "BOOL"],
      ["fn", "FN"],
      ["return", "RETURN"],
      ["if", "IF"],
      ["else", "ELSE"],
      ["while", "WHILE"],
      ["print", "PRINT"],
    ] as const;
    for (const [src, kind] of kws) {
      expect(first(src).kind).toBe(kind);
    }
  });

  test("identifier (not a keyword)", () => {
    const tok = first("foo");
    expect(tok.kind).toBe("IDENT");
    expect(tok.value).toBe("foo");
  });

  test("identifier with digits and underscores", () => {
    const tok = first("my_var2");
    expect(tok.kind).toBe("IDENT");
    expect(tok.value).toBe("my_var2");
  });

  test("keyword prefix is identifier", () => {
    const tok = first("printing");
    expect(tok.kind).toBe("IDENT");
    expect(tok.value).toBe("printing");
  });

  test("print 42;", () => {
    expect(kinds(tokenize("print 42;"))).toEqual([
      "PRINT",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("line comment is skipped", () => {
    expect(kinds(tokenize("// hello\nprint 42;"))).toEqual([
      "PRINT",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("comment at end of line", () => {
    expect(kinds(tokenize("print 42; // output"))).toEqual([
      "PRINT",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("comment at EOF without newline", () => {
    expect(kinds(tokenize("// comment"))).toEqual(["EOF"]);
  });

  test("multiple statements", () => {
    expect(kinds(tokenize("print 1;\nprint 2;"))).toEqual([
      "PRINT",
      "NUMBER",
      "SEMI",
      "PRINT",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("arithmetic operators", () => {
    expect(kinds(tokenize("+ - * /"))).toEqual([
      "PLUS",
      "MINUS",
      "STAR",
      "SLASH",
      "EOF",
    ]);
  });

  test("parentheses", () => {
    expect(kinds(tokenize("()"))).toEqual(["LPAREN", "RPAREN", "EOF"]);
  });

  test("full arithmetic expression", () => {
    expect(kinds(tokenize("(2 + 3) * 4;"))).toEqual([
      "LPAREN",
      "NUMBER",
      "PLUS",
      "NUMBER",
      "RPAREN",
      "STAR",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("slash is not confused with line comment", () => {
    expect(kinds(tokenize("3 / 2;"))).toEqual([
      "NUMBER",
      "SLASH",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("two-char tokens: == != && ||", () => {
    expect(kinds(tokenize("== != && ||"))).toEqual([
      "EQEQ",
      "NEQ",
      "AND",
      "OR",
      "EOF",
    ]);
  });

  test("single-char: = < > !", () => {
    expect(kinds(tokenize("= < > !"))).toEqual([
      "ASSIGN",
      "LT",
      "GT",
      "BANG",
      "EOF",
    ]);
  });

  test("= vs == disambiguation", () => {
    expect(kinds(tokenize("x = 1 == 2;"))).toEqual([
      "IDENT",
      "ASSIGN",
      "NUMBER",
      "EQEQ",
      "NUMBER",
      "SEMI",
      "EOF",
    ]);
  });

  test("! vs != disambiguation", () => {
    expect(kinds(tokenize("!x != y"))).toEqual([
      "BANG",
      "IDENT",
      "NEQ",
      "IDENT",
      "EOF",
    ]);
  });

  test("lone & throws LexError", () => {
    expect(() => tokenize("&")).toThrow(LexError);
  });

  test("lone | throws LexError", () => {
    expect(() => tokenize("|")).toThrow(LexError);
  });

  test("colon", () => {
    expect(first(":").kind).toBe("COLON");
  });

  test("comma", () => {
    expect(first(",").kind).toBe("COMMA");
  });

  test("arrow ->", () => {
    const tok = first("->");
    expect(tok.kind).toBe("ARROW");
    expect(tok.value).toBe("->");
  });

  test("minus is not confused with arrow", () => {
    expect(kinds(tokenize("- >"))).toEqual(["MINUS", "GT", "EOF"]);
  });

  test("function declaration tokens", () => {
    expect(kinds(tokenize("fn foo(x: int) -> bool {}"))).toEqual([
      "FN",
      "IDENT",
      "LPAREN",
      "IDENT",
      "COLON",
      "INT",
      "RPAREN",
      "ARROW",
      "BOOL",
      "LBRACE",
      "RBRACE",
      "EOF",
    ]);
  });

  test("unknown character throws LexError", () => {
    expect(() => tokenize("@")).toThrow(LexError);
  });

  test("large number token", () => {
    const tok = first("99999999999999999");
    expect(tok.kind).toBe("NUMBER");
    expect(tok.value).toBe("99999999999999999");
  });

  test("multiple consecutive comments", () => {
    expect(kinds(tokenize("// a\n// b\n42"))).toEqual(["NUMBER", "EOF"]);
  });

  test("empty block tokens", () => {
    expect(kinds(tokenize("{}"))).toEqual(["LBRACE", "RBRACE", "EOF"]);
  });

  test("position tracking", () => {
    const tokens = tokenize("print 42;\nprint 7;");
    expect(tokens[0]).toMatchObject({ line: 1, col: 1 });
    expect(tokens[1]).toMatchObject({ line: 1, col: 7 });
    expect(tokens[3]).toMatchObject({ line: 2, col: 1 });
    expect(tokens[4]).toMatchObject({ line: 2, col: 7 });
  });
});
