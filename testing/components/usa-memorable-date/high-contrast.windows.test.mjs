import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { textFields } from "#components/usa-memorable-date/date.mjs";
import {
  expectAllBoundaryAndRingContrast,
  expectMonthShownWhileFocused,
} from "#components/usa-memorable-date/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "memorable-date",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, each field border and
 * focus ring stays painted at 3:1, and the focused month still paints the
 * month chosen with type-ahead.
 */
async function expectFieldsPainted(page) {
  await expectAllBoundaryAndRingContrast(page, textFields);
  await expectMonthShownWhileFocused(page);
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, Tab through the three fields and type a month into the select.
   * Expected: OS and browser palettes agree, each border and focus ring
   * contrasts at least 3:1 with the page, and the focused month paints its
   * value.
   */
  test(
    "[MM-W01] The field borders, focus rings and focused month value stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "default", expectFieldsPainted);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, Tab through the three fields and type a month into the select.
   * Expected: OS and browser palettes agree, each border and focus ring
   * contrasts at least 3:1 with the page, and the focused month paints its
   * value.
   */
  test(
    "[MM-W01] The field borders, focus rings and focused month value stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "default", expectFieldsPainted);
    },
  );
});
