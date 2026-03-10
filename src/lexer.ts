import { LexError } from "./errors.ts";

/** Every kind of token the lexer can produce. */
export type TokenKind =
  | "NUMBER"
  | "IDENT"
  | "TRUE"
  | "FALSE"
  | "INT"
  | "BOOL"
  | "FN"
  | "RETURN"
  | "IF"
  | "ELSE"
  | "WHILE"
  | "PRINT"
  | "PLUS"
  | "MINUS"
  | "STAR"
  | "SLASH"
  | "EQEQ"
  | "NEQ"
  | "LT"
  | "GT"
  | "AND"
  | "OR"
  | "BANG"
  | "ASSIGN"
  | "SEMI"
  | "COLON"
  | "COMMA"
  | "ARROW"
  | "LPAREN"
  | "RPAREN"
  | "LBRACE"
  | "RBRACE"
  | "EOF";

/** A single token produced by the lexer. `value` holds the raw source text. */
export interface Token {
  kind: TokenKind;
  value: string;
  line: number;
  col: number;
}

/** Maps keyword strings to their token kinds. */
const KEYWORDS = new Map<string, TokenKind>([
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
]);

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

function isAlpha(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

function isAlphaNumeric(ch: string): boolean {
  return isAlpha(ch) || isDigit(ch);
}

/** Converts source code into a flat array of tokens, ending with EOF. */
export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let line = 1;
  let col = 1;

  while (pos < source.length) {
    const ch = source.charAt(pos);

    // Skip whitespace
    if (ch === " " || ch === "\t" || ch === "\r") {
      pos++;
      col++;
      continue;
    }
    if (ch === "\n") {
      pos++;
      line++;
      col = 1;
      continue;
    }

    // Skip line comments
    if (ch === "/" && source.charAt(pos + 1) === "/") {
      while (pos < source.length && source.charAt(pos) !== "\n") {
        pos++;
      }
      continue;
    }

    const startLine = line;
    const startCol = col;

    // Numbers
    if (isDigit(ch)) {
      let value = "";
      while (pos < source.length && isDigit(source.charAt(pos))) {
        value += source.charAt(pos);
        pos++;
        col++;
      }
      tokens.push({ kind: "NUMBER", value, line: startLine, col: startCol });
      continue;
    }

    // Identifiers and keywords
    if (isAlpha(ch)) {
      let value = "";
      while (pos < source.length && isAlphaNumeric(source.charAt(pos))) {
        value += source.charAt(pos);
        pos++;
        col++;
      }
      const kind = KEYWORDS.get(value) ?? "IDENT";
      tokens.push({ kind, value, line: startLine, col: startCol });
      continue;
    }

    // Punctuation and operators
    if (ch === ";") {
      tokens.push({ kind: "SEMI", value: ";", line: startLine, col: startCol });
      pos++;
      col++;
      continue;
    }
    if (ch === "+") {
      tokens.push({ kind: "PLUS", value: "+", line: startLine, col: startCol });
      pos++;
      col++;
      continue;
    }
    if (ch === "-") {
      tokens.push({
        kind: "MINUS",
        value: "-",
        line: startLine,
        col: startCol,
      });
      pos++;
      col++;
      continue;
    }
    if (ch === "*") {
      tokens.push({ kind: "STAR", value: "*", line: startLine, col: startCol });
      pos++;
      col++;
      continue;
    }
    if (ch === "/") {
      tokens.push({
        kind: "SLASH",
        value: "/",
        line: startLine,
        col: startCol,
      });
      pos++;
      col++;
      continue;
    }
    if (ch === "(") {
      tokens.push({
        kind: "LPAREN",
        value: "(",
        line: startLine,
        col: startCol,
      });
      pos++;
      col++;
      continue;
    }
    if (ch === ")") {
      tokens.push({
        kind: "RPAREN",
        value: ")",
        line: startLine,
        col: startCol,
      });
      pos++;
      col++;
      continue;
    }

    throw new LexError(startLine, startCol, `Unexpected character '${ch}'`);
  }

  tokens.push({ kind: "EOF", value: "", line, col });
  return tokens;
}
