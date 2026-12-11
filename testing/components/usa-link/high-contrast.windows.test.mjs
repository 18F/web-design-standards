import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectExternalIconsPainted,
  expectFocusPaintedOnEveryLink,
  expectUnderlinedInEachState,
} from "#components/usa-link/assertions.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "link",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. At 1280px and at 320px, Tab through
 * the six links comparing screenshots before and after each Tab, then hover,
 * press and focus each link at 1280px.
 * Expected: every link paints its focus ring color on all four sides, and
 * stays underlined idle, hovered, pressed and focused, so links remain
 * distinct from the text around them without their authored colors.
 */
async function expectFocusAndUnderlinesVisible(page) {
  await expectFocusPaintedOnEveryLink(page, "default");
  await expectUnderlinedInEachState(page, "default");
}

/**
 * Scenario: the same runner and palette. At 1280px and at 320px, hide the
 * icon after each of the three external links and compare the pixels.
 * Expected: each icon still paints at least 20 pixels at 3:1 against the
 * background behind it, so the mark that says a link leaves the site is not
 * lost in high-contrast mode.
 */
async function expectExternalIconsVisible(page) {
  await expectExternalIconsPainted(page, "default");
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test(
      "[LK-W01] Keyboard focus and underlines stay visible on every link",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          "default",
          expectFocusAndUnderlinesVisible,
        );
      },
    );

    /**
     * Scenario: the default story in an installed light palette, where
     * Chromium forces the icon's currentColor background to Canvas.
     * Expected: every external icon keeps at least 3:1 contrast with the
     * page behind it.
     */
    test(
      "[LK-W02] The external link icon stays visible at 1280px and 320px",
      {
        timeout: installedPaletteTimeout,
        tags: ["LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette(
          "light",
          "default",
          expectExternalIconsVisible,
        );
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("default variant", () => {
    test(
      "[LK-W01] Keyboard focus and underlines stay visible on every link",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          "default",
          expectFocusAndUnderlinesVisible,
        );
      },
    );

    /**
     * Scenario: the default story in an installed dark palette, where
     * Chromium forces the icon's currentColor background to Canvas.
     * Expected: every external icon keeps at least 3:1 contrast with the
     * page behind it.
     */
    test(
      "[LK-W02] The external link icon stays visible at 1280px and 320px",
      {
        timeout: installedPaletteTimeout,
        tags: ["LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette(
          "dark",
          "default",
          expectExternalIconsVisible,
        );
      },
    );
  });
});
