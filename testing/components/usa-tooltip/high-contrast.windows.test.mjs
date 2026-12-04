import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectFocusRingOnEachTrigger,
  expectTooltipTextContrast,
} from "#components/usa-tooltip/assertions.mjs";
import { pointAway } from "#components/usa-tooltip/tooltips.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "tooltip",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette,
 * one tooltip story on a page with reduced motion, as in the browser
 * projects, the headed browser's pointer parked in the page corner and
 * actual Tab navigation onto each trigger.
 * Expected: each shown tooltip's text has at least 4.5:1 contrast with its
 * background, and keyboard focus paints a ring on each trigger.
 */
async function expectPaletteKeepsTooltipsVisible(palette, variant) {
  await withVariantInPalette(
    palette,
    variant,
    async (page) => {
      // The headed browser has a real pointer, which can rest on a trigger
      // and show its tooltip before focus moves.
      await pointAway(page);
      await expectTooltipTextContrast(page, variant, "installed palette");
      await expectFocusRingOnEachTrigger(page, variant);
    },
    // Reduced motion matches the browser projects: without it the tooltip
    // body fades in over 0.08s and counts as shown at any opacity above 0,
    // so its text contrast was read mid-fade.
    { contextOptions: { reducedMotion: desktopContext.reducedMotion } },
  );
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("light", "default");
      },
    );
  });

  describe("utility variant", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("light", "utility");
      },
    );
  });

  describe("test pattern", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("light", "test");
      },
    );
  });

  describe("non-button test pattern", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("light", "non-button");
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("dark", "default");
      },
    );
  });

  describe("utility variant", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("dark", "utility");
      },
    );
  });

  describe("test pattern", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("dark", "test");
      },
    );
  });

  describe("non-button test pattern", () => {
    test(
      "[TT-W01] Tooltip text and focus rings stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTooltipsVisible("dark", "non-button");
      },
    );
  });
});
