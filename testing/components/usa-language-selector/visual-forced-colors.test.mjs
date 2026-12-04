import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { mobileViewport } from "#components/usa-language-selector/assertions.mjs";
import { expectForcedColorsKeepSelector } from "#components/usa-language-selector/paint.mjs";

/**
 * Scenario: emulate forced colors on each example, then read and Tab through
 * the button and any links in its open list.
 * Expected: the button stays bounded or underlined, text stays at least 4.5:1
 * and focus paints a ring on every control Tab reaches.
 */
describe("forced colors", { tags: ["WEBKIT-FORCED-COLORS"] }, () => {
  /**
   * Scenario: emulate forced colors on the default example, read the Español
   * button, then Tab to it.
   * Expected: the button keeps an edge with at least 3:1 contrast against the
   * page, its text stays at least 4.5:1 and focus paints a ring.
   */
  test("[LN-V06] Forced colors keep the button, its text and focus rings visible", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openLanguageSelector("default");
    await expectForcedColorsKeepSelector(page, { boxed: true });
  });

  /**
   * Scenario: emulate forced colors on the three-or-more example, read the
   * button, open the list with the keyboard and Tab through each link.
   * Expected: the button keeps an edge with at least 3:1 contrast against the
   * page, all text stays at least 4.5:1 and focus paints a ring on the button
   * and each link.
   */
  test("[LN-V06] Forced colors keep the three-or-more button, links and focus rings visible", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openLanguageSelector("three-or-more");
    await expectForcedColorsKeepSelector(page, { boxed: true });
  });

  /**
   * Scenario: emulate forced colors on the unstyled example, read the button,
   * open the list with the keyboard and Tab through each link.
   * Expected: the button keeps its underline, all text stays at least 4.5:1
   * and focus paints a ring on the button and each link.
   */
  test("[LN-V06] Forced colors keep the unstyled button, links and focus rings visible", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openLanguageSelector("unstyled");
    await expectForcedColorsKeepSelector(page, { boxed: false });
  });

  /**
   * Scenario: emulate forced colors on the in-header example at 1280px, read
   * the button, open the list with the keyboard and Tab through each link.
   * Expected: the button keeps an edge with at least 3:1 contrast against the
   * page, all text stays at least 4.5:1 and focus paints a ring on the button
   * and each link.
   */
  test("[LN-V06] Forced colors keep the in-header button, links and focus rings visible", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await openLanguageSelector("in-header");
    await expectForcedColorsKeepSelector(page, { boxed: true });
  });

  /**
   * Scenario: emulate forced colors on the in-header example's mobile copy,
   * read the button, open the list with the keyboard and Tab through each
   * link.
   * Expected: the borderless mobile button keeps its underline, all text stays
   * at least 4.5:1 and focus paints a ring on the button and each link.
   */
  test("[LN-V06-mobile] Forced colors keep the mobile button, links and focus rings visible", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectForcedColorsKeepSelector(page, { boxed: false });
  });

  describe("negative controls", () => {
    /**
     * Scenario: emulate forced colors and remove every outline in the
     * three-or-more example.
     * Expected: the forced colors check rejects the unpainted button ring.
     */
    test(
      "[LN-V06] A control without an outline fails the forced colors check",
      { tags: ["control"] },
      async ({ page, openLanguageSelector }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openLanguageSelector("three-or-more");
        await page.addStyleTag({
          content:
            ".usa-language-container :focus { outline: none !important; }",
        });
        await expect(
          expectForcedColorsKeepSelector(page, { boxed: true }),
        ).rejects.toThrow(/Outline style on button "Languages"/);
      },
    );
  });
});
