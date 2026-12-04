import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectIconPainted,
} from "#components/usa-site-alert/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "site-alert",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. At 1280px and at 320px, Tab through
 * both links of the emergency list comparing screenshots before and after
 * each Tab.
 * Expected: OS and browser palettes agree, and every link paints its focus
 * ring color on all four sides of each line it fills.
 */
const expectFocusVisible = (page) =>
  expectFocusPaintedOnEveryLink(page, "emergency-list");

describe("installed light palette", () => {
  describe("emergency-list variant", () => {
    test(
      "[SA-W01] Keyboard focus paints a ring on every link at 1280px and 320px",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "light",
          "emergency-list",
          expectFocusVisible,
        );
      },
    );

    /**
     * Scenario: the emergency list in an installed light palette, where the
     * alert behind the status icon turns the palette's window color; hide
     * the icon and compare the pixels.
     * Expected: OS and browser palettes agree, and the icon is still painted
     * at least 3:1 against the alert behind it.
     */
    test(
      "[SA-W02] The status icon stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["SA-ICON-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette(
          "light",
          "emergency-list",
          expectIconPainted,
        );
      },
    );
  });
});

describe("installed dark palette", () => {
  describe("emergency-list variant", () => {
    test(
      "[SA-W01] Keyboard focus paints a ring on every link at 1280px and 320px",
      { timeout: installedPaletteTimeout },
      async () => {
        await withVariantInPalette(
          "dark",
          "emergency-list",
          expectFocusVisible,
        );
      },
    );

    /**
     * Scenario: the emergency list in an installed dark palette, where the
     * alert behind the status icon turns black; hide the icon and compare
     * the pixels.
     * Expected: OS and browser palettes agree, and the icon is still painted
     * at least 3:1 against the alert behind it.
     */
    test(
      "[SA-W02] The status icon stays visible",
      {
        timeout: installedPaletteTimeout,
        tags: ["SA-ICON-FORCED-COLORS"],
      },
      async () => {
        await withVariantInPalette("dark", "emergency-list", expectIconPainted);
      },
    );
  });
});
