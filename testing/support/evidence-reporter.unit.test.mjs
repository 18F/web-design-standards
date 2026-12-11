// Evidence keeps the first line of each error, short enough to quote in the
// report.
import { describe, expect, test } from "vitest";
import { errorLineLimit, firstErrorLine } from "./evidence-reporter.mjs";

describe("error lines", () => {
  test("keeps only the first line", () => {
    expect(firstErrorLine("expected false to be true\n  at test.mjs:3")).toBe(
      "expected false to be true",
    );
  });

  test("keeps a line at the limit whole", () => {
    const line = "x".repeat(errorLineLimit);
    expect(firstErrorLine(line)).toBe(line);
  });

  test("cuts a longer line at the limit and marks the cut", () => {
    const line = `${"x".repeat(errorLineLimit)}tail`;
    expect(firstErrorLine(line)).toBe(`${"x".repeat(errorLineLimit)}...`);
  });

  test("names an error that has no string message", () => {
    for (const message of [undefined, null, "", { code: "FIXTURE_OFFLINE" }])
      expect(firstErrorLine(message)).toBe("Error with no message");
  });
});
