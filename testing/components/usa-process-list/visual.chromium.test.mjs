import { describe } from "vitest";
import { expectDarkCanvas } from "#support/forced-colors.mjs";
import { test } from "#components/usa-process-list/browser.mjs";
import { expectForcedColorsKeepStepsReadable } from "#components/usa-process-list/paint.mjs";

describe("default variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the black Canvas
   * fill of their circles and stay painted, and the step text keeps at least
   * 4.5:1 contrast with the page.
   */
  test(
    "[PL-V03-dark] Forced colors keep step numbers and step text readable with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openProcessList("default");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepStepsReadable(page, 9);
    },
  );
});

describe("custom-sizing variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the black Canvas
   * fill of their circles and stay painted, and the step text keeps at least
   * 4.5:1 contrast with the page.
   */
  test(
    "[PL-V03-dark] Forced colors keep step numbers and step text readable with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openProcessList("custom-sizing");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepStepsReadable(page, 6);
    },
  );
});

describe("no-text variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the black Canvas
   * fill of their circles and stay painted, and the step titles keep at least
   * 4.5:1 contrast with the page.
   */
  test(
    "[PL-V03-dark] Forced colors keep step numbers and step titles readable with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openProcessList("no-text");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepStepsReadable(page, 3);
    },
  );
});
