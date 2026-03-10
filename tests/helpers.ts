import { Interpreter } from "../src/interpreter.ts";
import { tokenize } from "../src/lexer.ts";
import { parse } from "../src/parser.ts";
import { analyze } from "../src/semantic.ts";

/** Runs source through the full pipeline, returning captured output lines. */
export function run(source: string): string[] {
  const output: string[] = [];
  const tokens = tokenize(source);
  const ast = parse(tokens);
  const checked = analyze(ast);
  const interpreter = new Interpreter((msg: string) => output.push(msg));
  interpreter.run(checked);
  return output;
}

/** Runs source expecting a thrown error, and returns it. Throws if no error occurs. */
export function runError(source: string): Error {
  try {
    run(source);
  } catch (e) {
    if (e instanceof Error) {
      return e;
    }
    throw e;
  }
  throw new Error("Expected an error but none was thrown");
}
