import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-icon-list/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectDoAndDontShapesDiffer,
  expectForcedColorsKeepIcons,
} from "#components/usa-icon-list/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "icon-list",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it, showing the default story, whose
 * green and red icons mark two things to do and one to avoid.
 * Expected: forced colors replace the authored colors, each of the three
 * icons paints with at least 3:1 contrast with the page, and the cancel
 * icon keeps a shape distinct from the two check icons once both turn the
 * same system color.
 */
async function expectIconsKeepContrastAndShape(page) {
  await expectForcedColorsKeepIcons(page, 3);
  await expectDoAndDontShapesDiffer(page);
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[IL-W01] Every icon stays visible and the don't icon keeps its own shape",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          "default",
          expectIconsKeepContrastAndShape,
        );
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[IL-W01] Every icon stays visible and the don't icon keeps its own shape",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          "default",
          expectIconsKeepContrastAndShape,
        );
      },
    );
  });
});
