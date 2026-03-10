import { expect, test } from "bun:test";
import { run } from "./helpers.ts";

test("empty source produces no output", () => {
  const output = run("");
  expect(output).toEqual([]);
});
