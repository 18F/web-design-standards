import { describe } from "vitest";
import { test, expect } from "#components/usa-icon-list/browser.mjs";
import { expectDarkCanvas } from "#support/forced-colors.mjs";
import { expectForcedColorsKeepIcons } from "#components/usa-icon-list/paint.mjs";

describe("default variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette and open the default
   * story.
   * Expected: every icon paints with at least 3:1 contrast with the black
   * Canvas around it.
   */
  test(
    "[IL-V04-dark] Forced colors keep every icon visible with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("default");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("custom-rich variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette and open the custom-rich
   * story.
   * Expected: every icon paints with at least 3:1 contrast with the black
   * Canvas around it.
   */
  test(
    "[IL-V04-dark] Forced colors keep every icon visible with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("custom-rich");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("custom-size variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette and open the custom-size
   * story.
   * Expected: every icon paints with at least 3:1 contrast with the black
   * Canvas around it.
   */
  test(
    "[IL-V04-dark] Forced colors keep every icon visible with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("custom-size");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("rich variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette and open the rich
   * story.
   * Expected: every icon paints with at least 3:1 contrast with the black
   * Canvas around it.
   */
  test(
    "[IL-V04-dark] Forced colors keep every icon visible with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("rich");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepIcons(page, 3);
    },
  );
});

describe("simple variant", () => {
  /**
   * Scenario: emulate forced colors with a dark palette and open the simple
   * story.
   * Expected: every icon paints with at least 3:1 contrast with the black
   * Canvas around it.
   */
  test(
    "[IL-V04-dark] Forced colors keep every icon visible with a dark palette",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("simple");
      await expectDarkCanvas(page);
      await expectForcedColorsKeepIcons(page, 4);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: emulate forced colors with a dark palette on the default story
   * with its icons opted out of forced colors and painted black, which the
   * light palette would pass.
   * Expected: the icon paint check rejects the first icon with no ink on the
   * black Canvas.
   */
  test(
    "[IL-V04-dark] An icon painted black in a dark palette fails the icon paint check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openIconList }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
      await openIconList("default");
      await expectDarkCanvas(page);
      await page.addStyleTag({
        content:
          ".usa-icon-list__icon .usa-icon { forced-color-adjust: none !important; color: rgb(0, 0, 0) !important; }",
      });
      await expect(expectForcedColorsKeepIcons(page, 3)).rejects.toThrow(
        /Icon 1 \(Wash your hands.*\) in forced colors must paint visible pixels/,
      );
    },
  );
});
