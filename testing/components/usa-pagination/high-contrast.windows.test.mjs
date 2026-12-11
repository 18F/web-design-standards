import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-pagination/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryControl,
  expectForcedColorsKeepCurrentDistinct,
} from "#components/usa-pagination/paint.mjs";

const { withVariantInPalette, openVariant } = createWindowsContrast({
  component: "pagination",
  startFixtureServer,
});

// The headed page opens at the 1280px desktop size, so both stories show
// their arrows.

/**
 * Under an installed Windows high contrast palette, the current page of the
 * link and button stories stays distinct from the other pages, and keyboard
 * focus paints a ring on every arrow and page.
 */
async function expectCurrentAndFocusVisible(page) {
  await expectForcedColorsKeepCurrentDistinct(page);
  await expectFocusPaintedOnEveryControl(page, "default");
  await openVariant(page, "buttons");
  await expectForcedColorsKeepCurrentDistinct(page);
  await expectFocusPaintedOnEveryControl(page, "buttons");
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, compare the current page of the default story with and without
   * its current class, then Tab through its seven controls comparing
   * screenshots before and after each Tab, and repeat on the buttons story.
   * Expected: OS and browser palettes agree, each current page paints at
   * least 100 pixels at 3:1 that a plain page does not, and every control
   * paints its focus ring color on all four sides.
   */
  test(
    "[PG-W01] The current page stays distinct and keyboard focus stays visible on every control",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectCurrentAndFocusVisible,
      );
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, compare the current page of the default story with and without
   * its current class, then Tab through its seven controls comparing
   * screenshots before and after each Tab, and repeat on the buttons story.
   * Expected: OS and browser palettes agree, each current page paints at
   * least 100 pixels at 3:1 that a plain page does not, and every control
   * paints its focus ring color on all four sides.
   */
  test(
    "[PG-W01] The current page stays distinct and keyboard focus stays visible on every control",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectCurrentAndFocusVisible,
      );
    },
  );
});
