import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedAtLayoutWidths,
  expectForcedBoundaries,
  expectIconContrast,
  hideForcedIcon,
} from "#components/usa-search/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "search",
  startFixtureServer,
});

/**
 * Under an installed palette the search icon paints at each width that shows
 * it, the field border and the button edge stay at 3:1, the button text at
 * 4.5:1 where it shows, and focus paints a ring on the button.
 */
const expectSearchPainted = (variant, withText) => async (page) => {
  await expectIconContrast(page, variant, hideForcedIcon);
  await expectForcedBoundaries(page, withText, "installed palette");
  await expectFocusPaintedAtLayoutWidths(page, 2);
};

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette and open the default story; at 320px compare the button with
   * and without its icon, read the field border, button edge and text, then
   * Tab onto the button at 320px, 768px and 1280px.
   * Expected: OS and browser palettes agree, the icon contrasts at least
   * 3:1 with the button, the border and edge at least 3:1 with the page,
   * the text at least 4.5:1, and focus paints a ring around the button.
   */
  test(
    "[SR-W01] The search icon, field border, button edge, button text and focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectSearchPainted("default", true),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette and open the small story; at 320px, 768px and 1280px compare
   * the button with and without its icon, read the field border and
   * button edge, then Tab onto the button at each width.
   * Expected: OS and browser palettes agree, the icon contrasts at least
   * 3:1 with the button, the border and edge at least 3:1 with the page,
   * and focus paints a ring around the button.
   */
  test(
    "[SR-W01] The small search icon, field border, button edge and focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "light",
        "small",
        expectSearchPainted("small", false),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, open the default story and Tab onto the field at 320px,
   * 768px and 1280px.
   * Expected: OS and browser palettes agree and the field paints its focus
   * ring on all four sides, its right edge not covered by the button.
   */
  test(
    "[SR-W02] The field keeps a focus ring on all four sides",
    {
      timeout: installedPaletteTimeout,
      tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"],
    },
    async () => {
      await withVariantInPalette("light", "default", (page) =>
        expectFocusPaintedAtLayoutWidths(page, 1),
      );
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette and open the default story; at 320px compare the button with
   * and without its icon, read the field border, button edge and text, then
   * Tab onto the button at 320px, 768px and 1280px.
   * Expected: OS and browser palettes agree, the icon contrasts at least
   * 3:1 with the button, the border and edge at least 3:1 with the page,
   * the text at least 4.5:1, and focus paints a ring around the button.
   */
  test(
    "[SR-W01] The search icon, field border, button edge, button text and focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectSearchPainted("default", true),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette and open the small story; at 320px, 768px and 1280px compare
   * the button with and without its icon, read the field border and
   * button edge, then Tab onto the button at each width.
   * Expected: OS and browser palettes agree, the icon contrasts at least
   * 3:1 with the button, the border and edge at least 3:1 with the page,
   * and focus paints a ring around the button.
   */
  test(
    "[SR-W01] The small search icon, field border, button edge and focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette(
        "dark",
        "small",
        expectSearchPainted("small", false),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, open the default story and Tab onto the field at 320px,
   * 768px and 1280px.
   * Expected: OS and browser palettes agree and the field paints its focus
   * ring on all four sides, its right edge not covered by the button.
   */
  test(
    "[SR-W02] The field keeps a focus ring on all four sides",
    {
      timeout: installedPaletteTimeout,
      tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"],
    },
    async () => {
      await withVariantInPalette("dark", "default", (page) =>
        expectFocusPaintedAtLayoutWidths(page, 1),
      );
    },
  );
});
