/** Entry point: reads a .sq file and pipes it through lexer → parser → analyzer → interpreter. */

import { LexError, ParseError, RuntimeError, SemanticError } from "./errors.ts";
import { Interpreter } from "./interpreter.ts";
import { tokenize } from "./lexer.ts";
import { parse } from "./parser.ts";
import { analyze } from "./semantic.ts";

async function main(): Promise<void> {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: bun run src/index.ts <file.sq>");
    process.exit(1);
  }

  const source = await Bun.file(filePath).text();

  const tokens = tokenize(source);
  const ast = parse(tokens);
  const checked = analyze(ast);
  const interpreter = new Interpreter();
  interpreter.run(checked);
}

main().catch((err) => {
  if (
    err instanceof LexError ||
    err instanceof ParseError ||
    err instanceof SemanticError ||
    err instanceof RuntimeError
  ) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
});
