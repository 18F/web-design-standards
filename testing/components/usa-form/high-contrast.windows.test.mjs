import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-form/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { expectForcedSignIn } from "#components/usa-form/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "form",
  startFixtureServer,
});

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, read the sign-in fields' painted borders and the submit
   * button's edge, and Tab through both fields, the show password button,
   * the submit button and the link.
   * Expected: OS and browser palettes agree, and every border, edge and
   * focus ring contrasts at least 3:1 with the page.
   */
  test(
    "[FM-W01] The sign-in field borders, submit edge and every focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("light", "sign-in", expectForcedSignIn);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, read the sign-in fields' painted borders and the submit
   * button's edge, and Tab through both fields, the show password button,
   * the submit button and the link.
   * Expected: OS and browser palettes agree, and every border, edge and
   * focus ring contrasts at least 3:1 with the page.
   */
  test(
    "[FM-W01] The sign-in field borders, submit edge and every focus ring stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withVariantInPalette("dark", "sign-in", expectForcedSignIn);
    },
  );
});
