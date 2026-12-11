import { describe } from "vitest";
import { expectDarkCanvas } from "#support/forced-colors.mjs";
import { test } from "#components/usa-table/browser.mjs";
import { expectForcedColorsKeepSortCues } from "#components/usa-table/paint.mjs";

describe("sortable variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette, Tab to the first
   * scroll container and sort button, then put the sortable story in all
   * three sort states.
   * Expected: focus rings and every sort icon paint with at least 3:1
   * contrast with the black Canvas behind them, and each icon keeps its
   * shape.
   */
  test(
    "[TB-V06-dark] Forced colors keep sort icons and focus rings visible with a dark palette",
    { tags: ["TB-SORT-ICON-CONTRAST-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openTable }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openTable("sortable");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepSortCues(page);
    },
  );
});
