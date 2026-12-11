import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-tag/fixture.mjs";
import { expectTextContrast } from "#support/color.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "tag",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it, showing the tag story.
 * Expected: the tag text keeps at least 4.5:1 contrast with the background
 * the tag paints in the palette's system colors.
 */
async function expectTagTextReadable(palette, variant) {
  await withVariantInPalette(palette, variant, (page) =>
    expectTextContrast(page.locator(".usa-tag"), {
      state: "installed palette",
    }),
  );
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[TG-W01] Tag text stays readable against its background",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectTagTextReadable("light", "default");
      },
    );
  });

  describe("big variant", () => {
    test(
      "[TG-W01] Tag text stays readable against its background",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectTagTextReadable("light", "big");
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[TG-W01] Tag text stays readable against its background",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectTagTextReadable("dark", "default");
      },
    );
  });

  describe("big variant", () => {
    test(
      "[TG-W01] Tag text stays readable against its background",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectTagTextReadable("dark", "big");
      },
    );
  });
});
