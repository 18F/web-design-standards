import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-alert/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectForcedColorsKeepIcon,
  expectForcedColorsKeepTextAndFocus,
} from "#components/usa-alert/assertions.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "alert",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. Read the error alert's text colors,
 * look for its link's underline, then, at 1280px and at 320px, Tab to the
 * link comparing screenshots before and after the Tab.
 * Expected: the heading and text keep their contrast minimum against the
 * palette's background, the link keeps its underline, and keyboard focus
 * paints the link's ring on all four sides, line by line if it wraps.
 */
async function expectPaletteKeepsTextAndFocus(palette) {
  await withVariantInPalette(palette, "error", (page) =>
    expectForcedColorsKeepTextAndFocus(page, "error"),
  );
}

/**
 * The icon is a background color shown through a mask, and a contrast
 * palette turns that background color into the page background color.
 * Scenario: the error alert in an installed contrast palette, screenshotted
 * with and without its type icon.
 * Expected: the icon is painted with at least 3:1 contrast against the
 * palette's background.
 * Source: https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties
 */
async function expectPaletteKeepsIcon(palette) {
  await withVariantInPalette(palette, "error", (page) =>
    expectForcedColorsKeepIcon(page, "error"),
  );
}

describe("installed light palette", () => {
  describe("error variant", () => {
    test(
      "[AL-W01] Text, the link underline and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTextAndFocus("light");
      },
    );

    /**
     * Scenario: the error alert in an installed light palette, where the
     * forced background behind the icon turns white.
     * Expected: the icon is still painted at 3:1 or more.
     */
    test(
      "[AL-W02] The type icon stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["AL-ICON-FORCED-COLORS"],
      },
      async () => {
        await expectPaletteKeepsIcon("light");
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("error variant", () => {
    test(
      "[AL-W01] Text, the link underline and keyboard focus stay visible",
      { timeout: installedPaletteTimeout },
      async () => {
        await expectPaletteKeepsTextAndFocus("dark");
      },
    );

    /**
     * Scenario: the error alert in an installed dark palette, where the
     * forced background behind the icon turns black.
     * Expected: the icon is still painted at 3:1 or more.
     */
    test(
      "[AL-W02] The type icon stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["AL-ICON-FORCED-COLORS"],
      },
      async () => {
        await expectPaletteKeepsIcon("dark");
      },
    );
  });
});
