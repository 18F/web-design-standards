import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-icon/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { expectIconsPainted } from "#components/usa-icon/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "icon",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and one icon variant, measured from a capture of the whole page.
 * Expected: every icon in the example paints its symbol with at least 3:1
 * contrast with the background around it, in its own computed text color, so
 * each icon takes the system color the palette gives its text, link or
 * button.
 */
async function expectPaletteKeepsIconsPainted(palette, variant, count) {
  await withVariantInPalette(palette, variant, (page) =>
    expectIconsPainted(page, { count, textColor: true }),
  );
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("light", "default", 243);
      },
    );
  });

  describe("sizes variant", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("light", "sizes", 9);
      },
    );
  });

  describe("consumer standalone example", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("light", "standalone", 4);
      },
    );
  });

  describe("consumer controls example", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("light", "controls", 2);
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("dark", "default", 243);
      },
    );
  });

  describe("sizes variant", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("dark", "sizes", 9);
      },
    );
  });

  describe("consumer standalone example", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("dark", "standalone", 4);
      },
    );
  });

  describe("consumer controls example", () => {
    test(
      "[IC-W01] Icons stay painted in their text color",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsIconsPainted("dark", "controls", 2);
      },
    );
  });
});
