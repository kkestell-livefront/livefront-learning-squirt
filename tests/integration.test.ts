import { describe, expect, test } from "bun:test";
import { Interpreter } from "../src/interpreter.ts";
import { tokenize } from "../src/lexer.ts";
import { parse } from "../src/parser.ts";
import { analyze } from "../src/semantic.ts";

/** Runs an example file through the full pipeline, returning captured output. */
async function runFile(path: string): Promise<string[]> {
  const source = await Bun.file(path).text();
  const output: string[] = [];
  const tokens = tokenize(source);
  const ast = parse(tokens);
  const checked = analyze(ast);
  const interpreter = new Interpreter((msg: string) => output.push(msg));
  interpreter.run(checked);
  return output;
}

describe("example programs", () => {
  test("empty.pl runs without output", async () => {
    expect(await runFile("examples/empty.pl")).toEqual([]);
  });

  test("hello.pl prints 42", async () => {
    expect(await runFile("examples/hello.pl")).toEqual(["42"]);
  });

  test("arithmetic.pl", async () => {
    const out = await runFile("examples/arithmetic.pl");
    expect(out.length).toBeGreaterThan(0);
  });

  test("factorial.pl prints 3628800", async () => {
    expect(await runFile("examples/factorial.pl")).toEqual(["3628800"]);
  });

  test("fizzbuzz.pl produces 20 lines", async () => {
    const out = await runFile("examples/fizzbuzz.pl");
    expect(out).toHaveLength(20);
    // First few values: 1, 2, 3(fizz), 4, 5(buzz)
    expect(out[0]).toBe("1");
    expect(out[1]).toBe("2");
    expect(out[2]).toBe("3"); // div by 3 → print 3
    expect(out[4]).toBe("5"); // div by 5 → print 5
    expect(out[14]).toBe("0"); // 15 is div by both → print 0
  });

  test("boolean.pl prints 1", async () => {
    expect(await runFile("examples/boolean.pl")).toEqual(["1"]);
  });
});
