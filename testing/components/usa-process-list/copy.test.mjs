import { describe } from "vitest";
import { test, expect } from "#components/usa-process-list/browser.mjs";

/** The text of each step heading, in order. */
const headingNames = (page) =>
  page
    .locator(".usa-process-list")
    .getByRole("heading")
    .evaluateAll((headings) =>
      headings.map((heading) => heading.textContent.trim()),
    );

describe("default variant", () => {
  /**
   * Expected: the three headings read, in order, "Start a process",
   * "Proceed to the second step" and "Complete the step-by-step process",
   * each naming what its step asks for.
   */
  test(
    "[PL-C01] Each step heading names its step",
    { tags: ["reviewed-copy"] },
    async ({ page, openProcessList }) => {
      await openProcessList("default");
      expect(await headingNames(page), "Step headings").toEqual([
        "Start a process",
        "Proceed to the second step",
        "Complete the step-by-step process",
      ]);
    },
  );
});

describe("custom-sizing variant", () => {
  /**
   * Expected: the three headings read, in order, "Start a process.",
   * "Proceed to the second step." and "Complete the step-by-step process.".
   */
  test(
    "[PL-C01] Each step heading names its step",
    { tags: ["reviewed-copy"] },
    async ({ page, openProcessList }) => {
      await openProcessList("custom-sizing");
      expect(await headingNames(page), "Step headings").toEqual([
        "Start a process.",
        "Proceed to the second step.",
        "Complete the step-by-step process.",
      ]);
    },
  );
});
