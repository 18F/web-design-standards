import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectRejectionNotColorAlone,
  expectRingContrast,
} from "#components/usa-file-input/paint.mjs";
import { single, specific } from "#components/usa-file-input/files.mjs";

const { withInstalledPalette, openVariant, expectBrowserFollowsPalette } =
  createWindowsContrast({ component: "file-input", startFixtureServer });

async function openEnhanced(page, variant) {
  await openVariant(page, variant);
  expect(await page.locator(".usa-file-input[data-enhanced]").count()).toBe(1);
}

/**
 * Under an installed Windows high contrast palette, the focus ring stays
 * painted at 3:1, and a rejected file still shows its bold error text, the cue
 * left once the palette replaces the drop target's red border.
 */
async function expectFileInputStatesSurvivePalette(page, windows, palette) {
  await openEnhanced(page, "default");
  await expectBrowserFollowsPalette(page, windows, palette);
  await expectRingContrast(page, single);

  await openEnhanced(page, "specific");
  await expectRejectionNotColorAlone(page);
  await expectRingContrast(page, specific);
}

describe("installed light palette", () => {
  test(
    "[FI-W01] Focus rings and the bold type error stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("light", ({ page, windows }) =>
        expectFileInputStatesSurvivePalette(page, windows, "light"),
      );
    },
  );
});

describe("installed dark palette", () => {
  test(
    "[FI-W01] Focus rings and the bold type error stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("dark", ({ page, windows }) =>
        expectFileInputStatesSurvivePalette(page, windows, "dark"),
      );
    },
  );
});
