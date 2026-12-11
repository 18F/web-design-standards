import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  input,
  textarea,
  typeCount,
  waitForLiveRegions,
} from "#components/usa-character-count/count.mjs";
import {
  expectBoundaryAndRingContrast,
  expectOverLimitNotColorAlone,
} from "#components/usa-character-count/paint.mjs";

const { withInstalledPalette, openVariant, expectBrowserFollowsPalette } =
  createWindowsContrast({ component: "character-count", startFixtureServer });

async function openDefault(page) {
  await openVariant(page, "default");
  await waitForLiveRegions(page);
}

/**
 * Under an installed Windows high contrast palette, both field borders and
 * focus rings stay painted at 3:1 under and over the limit, and going over the
 * limit still changes the count's words, the label and count weight and the
 * border width, the cues left once the palette replaces the red.
 */
async function expectCountStatesSurvivePalette(page, windows, palette) {
  await openDefault(page);
  await expectBrowserFollowsPalette(page, windows, palette);
  await expectBoundaryAndRingContrast(page, input);
  await expectBoundaryAndRingContrast(page, textarea);
  await typeCount(page, textarea, textarea.limit + 2);
  await expectBoundaryAndRingContrast(page, textarea);

  await openDefault(page);
  await expectOverLimitNotColorAlone(page, input);
  await expectBoundaryAndRingContrast(page, input);
}

describe("installed light palette", () => {
  test(
    "[CC-W01] Field borders, focus rings and over-limit cues stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("light", ({ page, windows }) =>
        expectCountStatesSurvivePalette(page, windows, "light"),
      );
    },
  );
});

describe("installed dark palette", () => {
  test(
    "[CC-W01] Field borders, focus rings and over-limit cues stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("dark", ({ page, windows }) =>
        expectCountStatesSurvivePalette(page, windows, "dark"),
      );
    },
  );
});
