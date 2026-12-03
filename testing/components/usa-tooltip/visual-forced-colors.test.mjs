import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  expectFocusRingOnEachTrigger,
  expectTooltipTextContrast,
} from "#components/usa-tooltip/assertions.mjs";

/**
 * Scenario: emulate forced colors, check that the browser substitutes system
 * colors, sample each shown tooltip's text, then Tab onto each trigger and
 * press Escape.
 * Expected: each tooltip's text is at least 4.5:1 against its system
 * background, and focus paints a ring on each trigger.
 */
async function expectForcedTooltipsAndRings(page, variant) {
  await expectForcedColorsApplied(page);
  await expectTooltipTextContrast(page, variant, "forced colors");
  await expectFocusRingOnEachTrigger(page, variant);
}

/**
 * Scenario: emulate forced colors on the default story, check that the browser
 * substitutes system colors, sample each shown tooltip's text, then Tab onto
 * each trigger.
 * Expected: tooltip text keeps 4.5:1 against its system background and focus
 * paints a ring on each trigger with the system palette in place.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TT-V04] Forced colors keep tooltip text and focus rings visible", async ({
      page,
      openTooltip,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("default");
      await expectForcedTooltipsAndRings(page, "default");
    });
  },
);

/**
 * Scenario: emulate forced colors on the utility story, check that the browser
 * substitutes system colors, sample each shown tooltip's text, then Tab onto
 * each trigger.
 * Expected: tooltip text keeps 4.5:1 against its system background and focus
 * paints a ring on each trigger with the system palette in place.
 */
describe(
  "utility variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TT-V04] Forced colors keep tooltip text and focus rings visible", async ({
      page,
      openTooltip,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("utility");
      await expectForcedTooltipsAndRings(page, "utility");
    });
  },
);

/**
 * Scenario: emulate forced colors on the test pattern, check that the browser
 * substitutes system colors, sample each shown tooltip's text, then Tab onto
 * each trigger.
 * Expected: tooltip text keeps 4.5:1 against its system background and focus
 * paints a ring on each trigger with the system palette in place.
 */
describe(
  "test pattern in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TT-V04] Forced colors keep tooltip text and focus rings visible", async ({
      page,
      openTooltip,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("test");
      await expectForcedTooltipsAndRings(page, "test");
    });
  },
);

/**
 * Scenario: emulate forced colors on the non-button test pattern, check that
 * the browser substitutes system colors, sample each shown tooltip's text,
 * then Tab onto each trigger.
 * Expected: tooltip text keeps 4.5:1 against its system background and focus
 * paints a ring on each trigger with the system palette in place.
 */
describe(
  "non-button test pattern in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[TT-V04] Forced colors keep tooltip text and focus rings visible", async ({
      page,
      openTooltip,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("non-button");
      await expectForcedTooltipsAndRings(page, "non-button");
    });
  },
);

describe("negative controls", () => {
  /**
   * Scenario: emulate forced colors on the default story and paint the
   * tooltip text in the Canvas page color.
   * Expected: the forced-colors text contrast check rejects the Show on top
   * tooltip.
   */
  test(
    "[TT-V04] Tooltip text in the page color fails the forced-colors text contrast check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openTooltip }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__body { color: Canvas !important; }",
      });
      await expect(
        expectForcedTooltipsAndRings(page, "default"),
      ).rejects.toThrow(/"Top" \(forced colors\) must contrast/);
    },
  );

  /**
   * Scenario: emulate forced colors on the default story and remove the
   * triggers' focus outline.
   * Expected: the forced-colors focus ring check rejects the first focused
   * trigger.
   */
  test(
    "[TT-V04] A trigger without a focus ring fails the forced-colors focus ring check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openTooltip }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__trigger:focus { outline: none !important; }",
      });
      await expect(
        expectForcedTooltipsAndRings(page, "default"),
      ).rejects.toThrow(/focus ring (width|style)/);
    },
  );
});
