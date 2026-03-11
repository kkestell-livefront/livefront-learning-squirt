# PL Compiler — Implementation Plan

## Context

We're building a toy compiler/interpreter for a small imperative language (integers, booleans, arithmetic, comparisons, logic, if/else, while, functions, print). The implementation is a classic four-phase pipeline: Lexer → Parser → Semantic Analyzer → Tree-walk Interpreter.

The code will be presented across four 1-hour lectures, so it must be clean, concise, well-documented, and suitable for students. We build in **vertical slices** — each commit adds working end-to-end functionality, not horizontal layers.

This plan also serves as a living document: each phase is checked off as completed, and corrections are noted inline.

---

Workflow:

1. Carefully review this file, and docs/SPEC.md.
2. Complete the implementation work for the phase. Do not work ahead.
3. Add JSDoc comments to all exported symbols (functions, classes, interfaces, type aliases). Keep them concise — one line is ideal.
4. Update this plan and/or docs/SPEC.md with any changes to correct mistakes, typos, or oversights discovered.
5. Ensure that all tests pass and examples run and produce the expected output.
6. Run biome for formatting and linting and fix any issues found.
7. Write a commit message following the 7 rules of great commit messages. Do not include any Claude attribution in your commit message (no free advertising).

Commands: `bun test`, `bun run lint`, `bun run format`, `bun run start`

---

## Project Structure

```
src/
  index.ts         # Entry point: wires pipeline together
  lexer.ts         # Lexer / tokenizer
  parser.ts        # Recursive descent + precedence climbing parser
  ast.ts           # AST node type definitions
  semantic.ts      # Semantic analysis and type checking
  interpreter.ts   # Tree-walk interpreter
  symtable.ts      # Symbol table (Scope + SymbolTable)
  types.ts         # Shared type definitions (Type)
  errors.ts        # Error classes (LexError, ParseError, SemanticError, RuntimeError)
tests/
  helpers.ts       # Shared test utilities (run, runError)
  smoke.test.ts
  pipeline.test.ts
  lexer.test.ts
  parser.test.ts
  semantic.test.ts
  interpreter.test.ts
  integration.test.ts
examples/
  empty.pl
  hello.pl
  arithmetic.pl
  fizzbuzz.pl
  factorial.pl
  boolean.pl
docs/
  SPEC.md          # Pure language specification
  PLAN.md          # This file (implementation plan)
```

---

## Key Design Decisions

1. **`Bun.file()` over `node:fs`** — per project conventions
2. **Dependency injection for output** — `Interpreter` takes `outputFn: (msg: string) => void` (defaults to `console.log`), enabling clean test capture without mocking
3. **Precedence climbing** — single `parseExpr(minPrec)` function with an operator table; extensible by adding table entries
4. **`ExprStmt` AST node** — required for bare function calls as statements (e.g., `fizzbuzz(20);`)
5. **`ReturnSignal` is not an Error** — a plain class used as a control flow mechanism via throw/catch to unwind the call stack
6. **All keywords in the lexer map from the start** — avoids confusing partial maps; unused keywords simply never appear in input until their commit
7. **Symbol table implemented fully in Phase 2** — it's a small pure data structure (~60 lines) with no phase dependencies
8. **Test helper in `tests/helpers.ts`** — shared `run(source)` returns output lines, `runError(source)` expects a thrown error

---

## Implementation Reference

TypeScript definitions serving as the implementation blueprint.

### AST Node Definitions (src/ast.ts)

```typescript
import type { Type } from "./types.ts";

interface Located {
  line: number;
  col: number;
}
interface Typed {
  resolvedType?: Type;
}

// Top level
export interface Program {
  kind: "Program";
  functions: FuncDecl[];
  body: Stmt[];
}

// Declarations
export interface FuncDecl extends Located {
  kind: "FuncDecl";
  name: string;
  params: Param[];
  returnType: Type;
  body: Block;
}
export interface Param {
  name: string;
  type: Type;
  line: number;
  col: number;
}

// Statements
export type Stmt =
  | AssignStmt
  | PrintStmt
  | ReturnStmt
  | IfStmt
  | WhileStmt
  | ExprStmt
  | Block;
export interface AssignStmt extends Located {
  kind: "Assign";
  name: string;
  expr: Expr;
}
export interface PrintStmt extends Located {
  kind: "Print";
  expr: Expr;
}
export interface ReturnStmt extends Located {
  kind: "Return";
  expr: Expr;
}
export interface IfStmt extends Located {
  kind: "If";
  cond: Expr;
  then: Stmt;
  else_: Stmt | null;
}
export interface WhileStmt extends Located {
  kind: "While";
  cond: Expr;
  body: Stmt;
}
export interface ExprStmt extends Located {
  kind: "ExprStmt";
  expr: Expr;
}
export interface Block extends Located {
  kind: "Block";
  stmts: Stmt[];
}

// Expressions
export type Expr =
  | NumberLit
  | BoolLit
  | Variable
  | UnaryExpr
  | BinaryExpr
  | CallExpr;
export interface NumberLit extends Located, Typed {
  kind: "NumberLit";
  value: number;
}
export interface BoolLit extends Located, Typed {
  kind: "BoolLit";
  value: boolean;
}
export interface Variable extends Located, Typed {
  kind: "Variable";
  name: string;
}
export interface UnaryExpr extends Located, Typed {
  kind: "Unary";
  op: "-" | "!";
  expr: Expr;
}
export interface BinaryExpr extends Located, Typed {
  kind: "Binary";
  op: "+" | "-" | "*" | "/" | "==" | "!=" | "<" | ">" | "&&" | "||";
  left: Expr;
  right: Expr;
}
export interface CallExpr extends Located, Typed {
  kind: "Call";
  name: string;
  args: Expr[];
}
```

### Symbol Table (src/symtable.ts)

```typescript
export interface FuncSig { params: { name: string; type: Type }[]; returnType: Type; }

export class Scope {
  private vars = new Map<string, Type>();
  define(name: string, type: Type): void { ... }
  lookup(name: string): Type | undefined { ... }
}

export class SymbolTable {
  private functions = new Map<string, FuncSig>();
  private scopes: Scope[] = [];
  defineFunc / lookupFunc — function registry
  pushScope / popScope — scope stack
  defineVar / lookupVar — walks scope stack from innermost out
}
```

### Error Classes (src/errors.ts)

Each extends `Error`, stores `line` and `col`, formats as `[Phase] Error at line:col: message`:

- `LexError`, `ParseError`, `SemanticError`, `RuntimeError`

### Interpreter Environment + ReturnSignal

```typescript
class Environment {
  private vars = new Map<string, Value>();
  constructor(private parent: Environment | null = null) {}
  define(name, value) — defines in current scope
  set(name, value) — walks up to find existing binding, defines in current if not found
  get(name) — walks up, throws if not found
}

class ReturnSignal { constructor(public value: Value) {} }
```

---

## Phases

### Phase 1: Project Scaffolding

- [x] Complete

**Goal**: Clean, linted, tested project skeleton. Zero compiler logic.

**Changes**:

- Install biome: `bun add -d @biomejs/biome`
- Create `biome.json` (formatter: 2-space indent, linter enabled, organize imports)
- Add `package.json` scripts: `test`, `lint`, `format`, `start`
- Move `index.ts` → `src/index.ts` (keep as placeholder)
- Create directories: `src/`, `tests/`, `examples/`
- Create `examples/empty.pl` (empty file)
- Create `tests/smoke.test.ts` — trivial test proving bun test works

**Verify**: `bun test` passes, `bun run lint` passes, `bun run format` passes.

---

### Phase 2: Noop End-to-End Pipeline

- [x] Complete

**Goal**: Full pipeline wired together with stubs. `bun run src/index.ts examples/empty.pl` exits cleanly with no output.

**Files to create**:

- `src/types.ts` — `export type Type = "int" | "bool";`
- `src/errors.ts` — all 4 error classes (fully implemented)
- `src/ast.ts` — all AST node interfaces (pure types, no logic)
- `src/lexer.ts` — stub: `tokenize()` returns `[EOF token]`
- `src/parser.ts` — stub: `parse()` returns empty `Program`
- `src/symtable.ts` — full implementation (~60 lines, pure data structure)
- `src/semantic.ts` — stub: `analyze(program)` returns program unchanged
- `src/interpreter.ts` — stub: `run(program)` does nothing; includes `Environment` class
- `src/index.ts` — reads file via `Bun.file()`, pipes through all 4 phases

**Files to create (tests)**:

- `tests/helpers.ts` — shared `run(source)` and `runError(source)` utilities
- `tests/pipeline.test.ts` — empty source runs through full pipeline without error

**Verify**: `bun run src/index.ts examples/empty.pl` exits 0. `bun test` passes.

---

### Phase 3: Integer Literals + Print (First Real Vertical Slice)

- [x] Complete

**Goal**: `print 42;` works end-to-end. Real logic in all four phases.

**Lexer** (`src/lexer.ts`): implement skip whitespace, skip `//` comments, lex `NUMBER`, all keywords (full keyword map), `SEMI`, `EOF`. Error on unknown characters.

**Parser** (`src/parser.ts`): `parseStmtList()`, `parseStmt()` handles `PrintStmt`, `parseExpr()` → `parsePrimary()` handles `NumberLit`. Consume `SEMI` after statements. Helper methods: `peek()`, `advance()`, `expect()`, `match()`.

**Semantic** (`src/semantic.ts`): walk body, `checkStmt()` for Print, `checkExpr()` for NumberLit (annotates `resolvedType: "int"`).

**Interpreter** (`src/interpreter.ts`): `run()` iterates body, `executeStmt()` for Print calls `outputFn`, `evalExpr()` for NumberLit returns value.

**New files**: `examples/hello.pl` (`print 42;`), `tests/lexer.test.ts`, `tests/parser.test.ts`, `tests/interpreter.test.ts`

**Notes**: Added `files.includes` to `biome.json` to scope linting to `src/` and `tests/` only. Used `charAt()` in the lexer to avoid non-null assertions on string indexing (Biome's `noNonNullAssertion` rule). Used `as Token` cast in parser's `peek()`/`advance()` (safe due to EOF sentinel).

**Verify**: `bun run src/index.ts examples/hello.pl` prints `42`.

---

### Phase 4: Arithmetic Expressions

- [x] Complete

**Goal**: `print (2 + 3) * 4;` outputs `20`. Precedence climbing parser.

**Lexer**: add `PLUS`, `MINUS`, `STAR`, `SLASH`, `LPAREN`, `RPAREN` recognition.

**Parser**: implement precedence climbing via `parseExpr(minPrec)` with operator table (levels 5-6 for now). `parseUnary()` for `-`. Parenthesized expressions in `parsePrimary()`.

**Semantic**: `Binary` node checking (both operands `int` for arithmetic, result `int`). `Unary` `-` checks operand `int`.

**Interpreter**: evaluate `+`, `-`, `*`, `/`. Division by zero → `RuntimeError`. Unary `-` negates.

**New files**: `examples/arithmetic.pl`
**Tests**: operator token lexing, precedence parsing (`1 + 2 * 3`), arithmetic evaluation, division by zero.

**Notes**: Precedence table and token-to-operator map are module-level constants outside `parse()`. Used `Math.trunc` for integer division (truncation toward zero, matching C/Java semantics). The `void match;` suppression line is kept since `match` remains unused until Phase 6.

**Verify**: `bun run src/index.ts examples/arithmetic.pl` prints correct result.

---

### Phase 5: Variables + Booleans + Comparisons + Logic

- [x] Complete

**Goal**: Variables via assignment, boolean literals, comparison and logical operators. Semantic analysis meaningfully type-checks.

**Lexer**: add `ASSIGN`, `EQEQ`, `NEQ`, `LT`, `GT`, `AND`, `OR`, `BANG`. Two-char token lookahead (`==`, `!=`, `&&`, `||`). Lone `&` and `|` produce `LexError`.

**Parser**: `AssignStmt` (IDENT + ASSIGN lookahead via `tokens[current + 1]`), precedence levels 1-4 in the table, `BoolLit` and `Variable` in primary, unary `!`.

**Semantic**: Rewrote to integrate `SymbolTable`. Variable tracking (first assign infers type, subsequent checks match). Variable lookup (error if undefined). Operator-specific type rules: arithmetic requires `int`→`int`, comparisons require `int`→`bool`, equality requires matching types→`bool`, logical requires `bool`→`bool`. Unary `-` requires `int`, `!` requires `bool`.

**Interpreter**: `Environment.get` now takes `line`/`col` for error reporting. `run()` creates a global `Environment` and threads it through `executeStmt`/`evalExpr`. Added `evalBinary()` helper with short-circuit `&&`/`||`. Assignment execution, variable evaluation, comparison/logical eval, unary `!`.

**New files**: `examples/boolean.pl`, `tests/semantic.test.ts`
**Tests**: two-char tokens, identifier vs keyword, assignment parsing, full precedence, undefined variable error, type mismatch, short-circuit, boolean literals, comparison operators.

**Notes**: `IDENT` and keywords (`TRUE`, `FALSE`) were already handled in the lexer from Phase 3. The `void match;` suppression is kept since `match()` remains unused until Phase 6.

**Verify**: `bun run src/index.ts examples/boolean.pl` prints `true` four times.

---

### Phase 6: Control Flow (if/else, while)

- [x] Complete

**Goal**: Conditionals and loops. The language is now Turing-complete.

**Lexer**: add `LBRACE`, `RBRACE` punctuation (keywords `IF`, `ELSE`, `WHILE` already in map).

**Parser**: `parseBlock()` returns `Block`. `IfStmt`: `if (expr) stmt [else stmt]`. `WhileStmt`: `while (expr) stmt`. Blocks as statements. `parseStmtList()` now stops at `RBRACE` in addition to `EOF`.

**Semantic**: condition must be `bool` for if/while. Blocks push/pop scope (variables inside a block are scoped to it).

**Interpreter**: if/else branching, while loop, block execution with child `Environment`.

**Update**: `examples/fizzbuzz.pl` — top-level fizzbuzz using while (no functions yet).
**Tests**: if/else parsing, while parsing, nested blocks, dangling else, non-bool condition error, scoping, loop counting.

**Notes**: The lexer needed `LBRACE`/`RBRACE` recognition added (token kinds were defined but not lexed). Removed the `void match;` suppression since `match()` is now used for optional `else` parsing. Dangling else naturally binds to the nearest `if` via greedy `match("ELSE")`.

**Verify**: `bun run src/index.ts examples/fizzbuzz.pl` produces correct output.

---

### Phase 7: Functions

- [x] Complete

**Goal**: Function declarations, calls, return. All example programs from the spec work.

**Lexer**: added `ARROW` (`->`), `COLON`, `COMMA` lexing (keywords `FN`, `RETURN`, `INT`, `BOOL` already in map). Modified the `-` case to check for `>` lookahead before emitting `MINUS`.

**Parser**: `parseFnDecl()` — `fn name(params) -> type block`. `parseParam()` — `name: type`. `parseType()` — `int` or `bool`. Call expressions in `parsePrimary()` via IDENT + LPAREN lookahead. Top-level: parse fn_decls before stmt_list. `ReturnStmt` in `parseStmt()`. `ExprStmt` as fallthrough for any expression followed by `;` (replaces the old "unexpected token" error for bare expressions).

**Semantic**: pre-pass registers all function signatures, checks for duplicates. `checkFnDecl()` — push scope with params (checking for duplicate param names), track `currentReturnType`, check body, pop. `Return` checks return type matches. `Call` validates function exists, arg count, and arg types. `ExprStmt` simply checks the expression.

**Interpreter**: `ReturnSignal` class (not an Error) for control flow. Functions stored in a `Map<string, FuncDecl>`. `callFunction()` creates child env from global (not caller), binds args, executes body, catches `ReturnSignal`. `ExprStmt` evaluates and discards.

**Update**: `examples/factorial.pl` (new), `examples/fizzbuzz.pl` (rewritten with function), `examples/boolean.pl` (rewritten with `isEven`).
**New files**: `tests/integration.test.ts` — runs all example files end-to-end.
**Tests**: fn parsing, call parsing, return, recursion (factorial), duplicate fn names, wrong arg count/types, return outside function, return type mismatch, expression statements. Updated the "unexpected token at top level" parser test to expect `ExprStmt` instead of `ParseError`.

**Verify**: `bun run src/index.ts examples/factorial.pl` prints `3628800`.

---

### Phase 8: Polish

- [x] Complete

**Goal**: Clean error messages, all examples verified.

**Changes**:

- `README.md` — rewrite: describe the language, usage, project structure
- Improve error messages across all phases for student-friendliness
- Edge case tests: large numbers, unterminated input, helpful parse errors
- Final lint + format pass

**Notes**: README rewritten from bun-init boilerplate to a proper project overview with quick start, example program, language features, project structure, and development commands. Parser error messages improved to show "end of input" instead of empty string when EOF is reached unexpectedly (`parsePrimary`, `parseType`). Added 16 edge case tests across all test files: large numbers, multiple comments, empty blocks, missing closing braces, EOF mid-expression, empty function bodies, missing semicolons, unterminated parens, arithmetic on booleans, nested type errors, calling variables as functions, large number arithmetic, negative division truncation, function default return values, deeply nested blocks, and boolean equality. Existing error messages were already student-friendly and required no further changes.

**Verify**: all tests pass, all examples run correctly, lint clean.
