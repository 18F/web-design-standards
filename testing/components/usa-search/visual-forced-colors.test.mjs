import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectFocusPaintedAtLayoutWidths,
  expectForcedBoundaries,
  expectIconContrast,
  hideForcedIcon,
} from "#components/usa-search/paint.mjs";

/**
 * Scenario: emulate forced colors and open the story.
 * Expected: the browser replaces authored colors with system colors, so the
 * checks that follow measure the forced palette.
 */
async function openForced(page, openSearch, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openSearch(variant);
  await expectForcedColorsApplied(page);
}

/**
 * Scenario: emulate forced colors in the default story and check the icon, the
 * field border, the button edge, its text and the focus rings.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[SR-V07] Forced colors keep the search icon visible at 320px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "default");
      await expectIconContrast(page, "default", hideForcedIcon);
    });

    test("[SR-V08] Forced colors keep the field border, the button edge and its text visible", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "default");
      await expectForcedBoundaries(page, true, "forced colors");
    });

    /**
     * Scenario: emulate forced colors and, at 320px, 768px and 1280px, Tab
     * onto the field, comparing a screenshot taken before focus arrived with
     * one after.
     * Expected: the field paints its focus ring color on all four sides, its
     * right edge not covered by the button.
     */
    test(
      "[SR-V09] Forced colors keep a focus ring on the field at 320px, 768px and 1280px",
      { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
      async ({ page, openSearch }) => {
        await openForced(page, openSearch, "default");
        await expectFocusPaintedAtLayoutWidths(page, 1);
      },
    );

    test("[SR-V09] Forced colors keep a focus ring on the button at 320px, 768px and 1280px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "default");
      await expectFocusPaintedAtLayoutWidths(page, 2);
    });
  },
);

/**
 * Scenario: emulate forced colors in the big story and check the icon, the
 * field border, the button edge, its text and the focus rings.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "big variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[SR-V07] Forced colors keep the search icon visible at 320px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "big");
      await expectIconContrast(page, "big", hideForcedIcon);
    });

    test("[SR-V08] Forced colors keep the field border, the button edge and its text visible", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "big");
      await expectForcedBoundaries(page, true, "forced colors");
    });

    /**
     * Scenario: emulate forced colors and, at 320px, 768px and 1280px, Tab
     * onto the field, comparing a screenshot taken before focus arrived with
     * one after.
     * Expected: the field paints its focus ring color on all four sides, its
     * right edge not covered by the button.
     */
    test(
      "[SR-V09] Forced colors keep a focus ring on the field at 320px, 768px and 1280px",
      { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
      async ({ page, openSearch }) => {
        await openForced(page, openSearch, "big");
        await expectFocusPaintedAtLayoutWidths(page, 1);
      },
    );

    test("[SR-V09] Forced colors keep a focus ring on the button at 320px, 768px and 1280px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "big");
      await expectFocusPaintedAtLayoutWidths(page, 2);
    });
  },
);

/**
 * Scenario: emulate forced colors in the small story and check the icon, the
 * field border, the button edge and the focus rings.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "small variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[SR-V07] Forced colors keep the search icon visible at 320px, 768px and 1280px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "small");
      await expectIconContrast(page, "small", hideForcedIcon);
    });

    test("[SR-V08] Forced colors keep the field border and the button edge visible", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "small");
      await expectForcedBoundaries(page, false, "forced colors");
    });

    /**
     * Scenario: emulate forced colors and, at 320px, 768px and 1280px, Tab
     * onto the field, comparing a screenshot taken before focus arrived with
     * one after.
     * Expected: the field paints its focus ring color on all four sides, its
     * right edge not covered by the button.
     */
    test(
      "[SR-V09] Forced colors keep a focus ring on the field at 320px, 768px and 1280px",
      { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
      async ({ page, openSearch }) => {
        await openForced(page, openSearch, "small");
        await expectFocusPaintedAtLayoutWidths(page, 1);
      },
    );

    test("[SR-V09] Forced colors keep a focus ring on the button at 320px, 768px and 1280px", async ({
      page,
      openSearch,
    }) => {
      await openForced(page, openSearch, "small");
      await expectFocusPaintedAtLayoutWidths(page, 2);
    });
  },
);

/**
 * Scenario: emulate forced colors and break the icon, the field border or
 * the button's ring with a system color that matches what is behind it.
 * Expected: each forced colors check rejects its broken part. WebKit ignores
 * emulated forced colors, so these controls cannot bite there.
 */
describe("negative controls", { tags: ["WEBKIT-FORCED-COLORS"] }, () => {
  /**
   * Scenario: with forced colors emulated, the small button's masked icon
   * takes the button's own ButtonFace color.
   * Expected: the icon check finds nothing painted at 320px.
   */
  test(
    "[SR-V07] An icon in the button's color fails the forced-colors icon check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openForced(page, openSearch, "small");
      await page.addStyleTag({
        content:
          '.usa-search [type="submit"]::before { background-color: ButtonFace !important; }',
      });
      await expect(
        expectIconContrast(page, "small", hideForcedIcon),
      ).rejects.toThrow(/Search icon at 320px must be painted/);
    },
  );

  /**
   * Scenario: with forced colors emulated, the field border takes the page's
   * Canvas color.
   * Expected: the boundary check rejects the field border.
   */
  test(
    "[SR-V08] A border in the page color fails the forced-colors boundary check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openForced(page, openSearch, "default");
      await page.addStyleTag({
        content: ".usa-search input { border-color: Canvas !important; }",
      });
      await expect(
        expectForcedBoundaries(page, true, "forced colors"),
      ).rejects.toThrow(/border rgb.* must contrast at least 3:1/);
    },
  );

  /**
   * Scenario: with forced colors emulated, the button's focus ring takes the
   * page's Canvas color.
   * Expected: the focus ring check finds no ring painted at 320px.
   */
  test(
    "[SR-V09] A ring in the page color fails the forced-colors focus ring check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openForced(page, openSearch, "default");
      await page.addStyleTag({
        content:
          ".usa-search button:focus { outline-color: Canvas !important; }",
      });
      await expect(expectFocusPaintedAtLayoutWidths(page, 2)).rejects.toThrow(
        /button "Search": .*Keyboard focus must paint visible pixels/,
      );
    },
  );
});
