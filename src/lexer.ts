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

/** Converts source code into a flat array of tokens, ending with EOF. */
export function tokenize(_source: string): Token[] {
  return [{ kind: "EOF", value: "", line: 1, col: 1 }];
}
