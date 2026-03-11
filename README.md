# The Squirt Programming Language

A toy compiler for a small imperative language, built for teaching compiler construction.

The implementation is a classic four-phase pipeline: **Lexer** -> **Parser** -> **Semantic Analyzer** -> **Tree-walk Interpreter**.

## Why Learn This Stuff?

You already use these ideas, whether you realize it or not. Parsing, compilation, and interpretation show up constantly in everyday software engineering, and understanding them makes you meaningfully better at your job.

Every time you write a config file parser, validate user input with complex rules, build a search query syntax, template an email, or transform data from one format to another, you're doing some form of parsing and interpretation. Techniques like tokenization, recursive descent parsing, and ASTs let you build solutions that are correct, maintainable, and extensible instead of fragile and ad hoc.

Compilers, linters, formatters, syntax highlighters, SQL engines, and HTML renderers are merely pipelines of well-understood phases. They're not magic. Once you've built a lexer, parser, and interpreter yourself, you stop being intimidated by the tools you use every day and start being able to debug, extend, and reason about them.

Building a language forces you to think precisely about recursion, tree traversal, scope, type systems, and state management. These are the same skills that make you better at designing APIs, structuring applications, and debugging gnarly production issues.

This repo walks through the full pipeline one working slice at a time, so you can see how each piece connects. You don't need a CS degree or a textbook — just curiosity and a willingness to follow along.

## Quick Start

```bash
bun install
bun run start examples/factorial.sq
```

Output:

```
3628800
```

## Example Program

```
fn factorial(n: int) -> int {
  if (n == 0) {
    return 1;
  } else {
    return n * factorial(n - 1);
  }
}

print factorial(10);
```

## Language Features

- **Types**: `int` and `bool` (statically checked, inferred from first assignment)
- **Variables**: declared by assignment (`x = 42;`), block-scoped
- **Arithmetic**: `+`, `-`, `*`, `/` (integer division truncates toward zero)
- **Comparisons**: `==`, `!=`, `<`, `>` (produce `bool`)
- **Logic**: `&&`, `||` (short-circuit), `!`
- **Control flow**: `if`/`else`, `while`, `{ }` blocks
- **Functions**: `fn name(params) -> type { body }`, with recursion
- **Output**: `print expr;`
- **Comments**: `// line comments`

See [docs/SPEC.md](docs/SPEC.md) for the full language specification.

## Project Structure

```
src/
  index.ts         Entry point: wires the pipeline together
  lexer.ts         Lexer / tokenizer
  parser.ts        Recursive descent + precedence climbing parser
  ast.ts           AST node type definitions
  semantic.ts      Semantic analysis and type checking
  interpreter.ts   Tree-walk interpreter
  symtable.ts      Symbol table (scopes + function signatures)
  types.ts         Shared type definitions
  errors.ts        Error classes (LexError, ParseError, SemanticError, RuntimeError)
tests/             Test suite (bun:test)
examples/          Example Squirt programs
docs/
  SPEC.md          Language specification
  PLAN.md          Implementation plan and history
```

## Commit History

Each commit adds a vertical slice of functionality across all compiler phases (lexer, parser, semantic analyzer, interpreter), so the language is always in a working state.

| # | Commit | Feature | Description |
|---|--------|---------|-------------|
| 1 | [`547ab0f`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/547ab0f) | Project scaffolding | Directory structure, Biome config, Bun scripts, and a smoke test to verify the toolchain |
| 2 | [`ed514f9`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/ed514f9) | End-to-end pipeline stubs | Lexer → Parser → Semantic → Interpreter wired together with stubs; error classes, symbol table, and Environment chain fully implemented |
| 3 | [`a26f217`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/a26f217) | Integer literals and print | First real vertical slice: `print 42;` works end-to-end across all four phases |
| 4 | [`6266e97`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/6266e97) | Arithmetic expressions | Binary operators (`+`, `-`, `*`, `/`), unary negation, and parenthesized grouping via a precedence climbing parser |
| 5 | [`069eebd`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/069eebd) | Variables, booleans, comparisons, and logical operators | Assignment with type inference, `true`/`false`, comparison operators (`==`, `!=`, `<`, `>`), and logical operators (`&&`, `||`, `!`) with short-circuit evaluation |
| 6 | [`50f0f69`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/50f0f69) | Control flow | `if`/`else`, `while` loops, and `{ }` blocks with block scoping, making the language Turing-complete |
| 7 | [`59dd964`](https://github.com/kkestell-livefront/livefront-learning-squirt/commit/59dd964) | Functions | `fn` declarations with typed parameters and return types, call expressions, `return` statements, recursion, and isolated call environments |

## Development

```bash
bun test          # Run tests
bun run lint      # Lint with Biome
bun run format    # Format with Biome
bun run start     # Run a .sq file: bun run start <file.sq>
```
