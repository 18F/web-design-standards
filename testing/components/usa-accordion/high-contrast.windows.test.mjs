import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { expectForcedColorsKeepButtonsAndFocus } from "#components/usa-accordion/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "accordion",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette,
 * one accordion story and actual Tab navigation.
 * Expected: the open and a closed button keep a boundary with at least 3:1
 * contrast with the page, their icons still show minus and plus, and keyboard
 * focus paints a ring in a system color with at least 3:1 contrast with the
 * page.
 */
async function expectPaletteKeepsAccordionVisible(palette, variant) {
  await withVariantInPalette(
    palette,
    variant,
    expectForcedColorsKeepButtonsAndFocus,
  );
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[AC-W01] Button boundaries, icons and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsAccordionVisible("light", "default");
      },
    );
  });

  describe("icon-end variant", () => {
    test(
      "[AC-W01] Button boundaries, icons and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsAccordionVisible("light", "icon-end");
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[AC-W01] Button boundaries, icons and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsAccordionVisible("dark", "default");
      },
    );
  });

  describe("icon-end variant", () => {
    test(
      "[AC-W01] Button boundaries, icons and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsAccordionVisible("dark", "icon-end");
      },
    );
  });
});
