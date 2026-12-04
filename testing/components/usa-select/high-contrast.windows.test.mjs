import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-select/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { expectBorderAndRingContrast } from "#support/color.mjs";
import {
  expectArrowContrast,
  expectFocusedTextPainted,
} from "#components/usa-select/paint.mjs";
import { selectId } from "#components/usa-select/select.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "select",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, the select's border and
 * focus ring stay painted at 3:1, the arrow the browser draws contrasts 3:1
 * with the fill, and the chosen value keeps 4.5:1 while focused.
 */
async function expectSelectPainted(page) {
  await expectBorderAndRingContrast(
    page,
    { id: selectId },
    { previous: "before-select" },
  );
  await expectArrowContrast(page);
  await expectFocusedTextPainted(page);
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, read the select's border and arrow, then Tab to it.
   * Expected: OS and browser palettes agree, the border and focus ring
   * contrast at least 3:1 with the page, the arrow at least 3:1 with the
   * fill, and the chosen value keeps 4.5:1 while focused.
   */
  test(
    "[SL-W01] The select border, focus ring, arrow and chosen value stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "default", expectSelectPainted);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, read the select's border and arrow, then Tab to it.
   * Expected: OS and browser palettes agree, the border and focus ring
   * contrast at least 3:1 with the page, the arrow at least 3:1 with the
   * fill, and the chosen value keeps 4.5:1 while focused.
   */
  test(
    "[SL-W01] The select border, focus ring, arrow and chosen value stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "default", expectSelectPainted);
    },
  );
});
