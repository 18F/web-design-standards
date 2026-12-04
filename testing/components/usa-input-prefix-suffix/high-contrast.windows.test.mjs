import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-input-prefix-suffix/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  card,
  errorCard,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import {
  expectAffixClearOfValue,
  expectGroupBoundaryContrast,
  expectRingAgainstPage,
} from "#components/usa-input-prefix-suffix/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "input-prefix-suffix",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, each group border and
 * focus ring in `fields` stays painted at 3:1 against the page, and once the
 * first field holds a value its affix still paints clear of the typed text.
 */
async function expectGroupsAndAffixPainted(page, fields) {
  for (const field of fields) {
    await expectGroupBoundaryContrast(page, field);
    await expectRingAgainstPage(page, field);
  }
  await typeValue(page, fields[0]);
  await expectAffixClearOfValue(page, fields[0]);
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, check both card number groups and Tab to each field, then type a
   * card number.
   * Expected: OS and browser palettes agree, each group border and focus ring
   * contrasts at least 3:1 with the page, and the prefix icon paints before
   * the typed number.
   */
  test(
    "[PS-W01] Each group border, focus ring and prefix icon stays visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "prefix", (page) =>
        expectGroupsAndAffixPainted(page, [card, errorCard]),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, check the weight group and Tab to its field, then type a weight.
   * Expected: OS and browser palettes agree, the group border and focus ring
   * contrast at least 3:1 with the page, and the suffix paints after the
   * typed weight.
   */
  test(
    "[PS-W01] The group border, focus ring and suffix stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "suffix", (page) =>
        expectGroupsAndAffixPainted(page, [weight]),
      );
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, check both card number groups and Tab to each field, then type a
   * card number.
   * Expected: OS and browser palettes agree, each group border and focus ring
   * contrasts at least 3:1 with the page, and the prefix icon paints before
   * the typed number.
   */
  test(
    "[PS-W01] Each group border, focus ring and prefix icon stays visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "prefix", (page) =>
        expectGroupsAndAffixPainted(page, [card, errorCard]),
      );
    },
  );

  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, check the weight group and Tab to its field, then type a weight.
   * Expected: OS and browser palettes agree, the group border and focus ring
   * contrast at least 3:1 with the page, and the suffix paints after the
   * typed weight.
   */
  test(
    "[PS-W01] The group border, focus ring and suffix stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "suffix", (page) =>
        expectGroupsAndAffixPainted(page, [weight]),
      );
    },
  );
});
