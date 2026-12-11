import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectForcedColorsKeepLinks } from "#components/usa-card/cards.mjs";

/**
 * Scenario: emulate forced colors on the default story, sample every card
 * link's edge and label, then Tab through the links at 1280px and 320px.
 * Expected: forced colors apply, each link's edge and label stay visible, and
 * every link paints its focus ring color on all four sides.
 */
describe(
  "default variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[CD-V04] Forced colors keep card link boundaries, labels and focus rings visible", async ({
      page,
      openCard,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("default");
      await expectForcedColorsKeepLinks(page, "default");
    });
  },
);

/**
 * Scenario: emulate forced colors on the flag story, whose images sit beside
 * the text at 1280px, sample every card link's edge and label, then Tab
 * through the links at 1280px and 320px.
 * Expected: forced colors apply, each link's edge and label stay visible, and
 * every link paints its focus ring color on all four sides.
 */
describe(
  "flag variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[CD-V04] Forced colors keep card link boundaries, labels and focus rings visible", async ({
      page,
      openCard,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("flag");
      await expectForcedColorsKeepLinks(page, "flag");
    });
  },
);

/**
 * Scenario: emulate forced colors on the media story, sample every card
 * link's edge and label, then Tab through the links at 1280px and 320px.
 * Expected: forced colors apply, each link's edge and label stay visible, and
 * every link paints its focus ring color on all four sides.
 */
describe(
  "media variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[CD-V04] Forced colors keep card link boundaries, labels and focus rings visible", async ({
      page,
      openCard,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("media");
      await expectForcedColorsKeepLinks(page, "media");
    });
  },
);

/**
 * Scenario: emulate forced colors on the test story, with its gray, blue and
 * bordered cards, sample every card link's edge and label, then Tab through
 * the links at 1280px and 320px.
 * Expected: forced colors apply, each link's edge and label stay visible, and
 * every link paints its focus ring color on all four sides.
 */
describe(
  "test variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[CD-V04] Forced colors keep card link boundaries, labels and focus rings visible", async ({
      page,
      openCard,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("test");
      await expectForcedColorsKeepLinks(page, "test");
    });
  },
);

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: emulate forced colors and repaint every card link border in
   * the Canvas page color, then run the forced-colors link check.
   * Expected: the check rejects the first link's missing boundary.
   */
  test(
    "[CD-V04] A card link border in the page color fails the forced-colors link check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCard }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-card a { border-color: Canvas !important; }",
      });
      await expect(
        expectForcedColorsKeepLinks(page, "default"),
      ).rejects.toThrow(/Visit Florida Keys \w+ boundary/);
    },
  );

  /**
   * Scenario: emulate forced colors and paint the second card link's focus
   * ring in the Canvas page color, then run the forced-colors link check.
   * Expected: the check rejects the ring, which paints no visible pixels.
   */
  test(
    "[CD-V04] A focus ring in the page color fails the forced-colors link check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCard }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCard("flag");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-card:nth-child(2) a:focus { outline-color: Canvas !important; }",
      });
      await expect(expectForcedColorsKeepLinks(page, "flag")).rejects.toThrow(
        /Keyboard focus must paint visible pixels/,
      );
    },
  );
});
