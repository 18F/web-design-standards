import { describe } from "vitest";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { test } from "#components/usa-side-navigation/browser.mjs";
import { expectFocusPaintedOnEveryLink } from "#components/usa-side-navigation/assertions.mjs";

describe("grid-container integration", () => {
  /**
   * Scenario: at 320px, Tab through all nine links of the side navigation in
   * a grid container, comparing screenshots before and after each Tab.
   * Expected: every link paints its focus ring color on all four sides.
   */
  test(
    "[SN-V01] Keyboard focus paints a ring on every link in a grid container at 320px",
    { tags: ["SN-LINK-FOCUS-CLIPPED"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("grid-container");
      await expectFocusPaintedOnEveryLink(page, "grid-container", [
        narrowViewport,
      ]);
    },
  );

  /**
   * Scenario: with forced colors emulated, at 320px, Tab through all nine
   * links of the side navigation in a grid container, comparing screenshots
   * before and after each Tab.
   * Expected: forced colors apply and every link paints its focus ring color
   * on all four sides.
   */
  test(
    "[SN-V06] Forced colors keep a focus ring on every link in a grid container at 320px",
    { tags: ["SN-LINK-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSideNavigation }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSideNavigation("grid-container");
      await expectForcedColorsApplied(page);
      await expectFocusPaintedOnEveryLink(page, "grid-container", [
        narrowViewport,
      ]);
    },
  );
});
