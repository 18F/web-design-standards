import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-text-input/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  errorInput,
  errorTextarea,
  input,
  textarea,
} from "#components/usa-text-input/fields.mjs";
import {
  expectBordersAndRings,
  expectErrorNotColorAlone,
  expectSuccessNotColorAlone,
} from "#components/usa-text-input/paint.mjs";

const { withVariantInPalette, openVariant } = createWindowsContrast({
  component: "text-input",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, both field borders and
 * focus rings stay painted at 3:1 in the default, error and success states,
 * and the error message, bold label and thicker borders stay, the cues left
 * once the palette replaces the red and green.
 */
async function expectFieldStatesPainted(page) {
  // Forced colors paint a hovered field's border in Highlight. The pointer
  // moves off the fields after each load, so each border is measured idle.
  const pointerAway = () => page.mouse.move(0, 0);
  const open = async (variant) => {
    await openVariant(page, variant);
    await pointerAway();
  };
  await pointerAway();
  await expectBordersAndRings(page, [input, textarea]);
  await open("error");
  await expectBordersAndRings(page, [errorInput, errorTextarea]);
  await open("success");
  await expectBordersAndRings(page, [input, textarea]);
  await expectErrorNotColorAlone(page, open);
  await expectSuccessNotColorAlone(page, open);
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, then with the pointer off the fields Tab to both fields in the
   * default, error and success states and compare the states.
   * Expected: OS and browser palettes agree, each border and focus ring
   * contrasts at least 3:1 with the page, and the error and success states
   * keep their message, bold label and 4px borders.
   */
  test(
    "[TI-W01] Field borders, focus rings and error and success cues stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "default", expectFieldStatesPainted);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, then with the pointer off the fields Tab to both fields in the
   * default, error and success states and compare the states.
   * Expected: OS and browser palettes agree, each border and focus ring
   * contrasts at least 3:1 with the page, and the error and success states
   * keep their message, bold label and 4px borders.
   */
  test(
    "[TI-W01] Field borders, focus rings and error and success cues stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "default", expectFieldStatesPainted);
    },
  );
});
