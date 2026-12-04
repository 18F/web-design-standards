import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectForcedColorsKeepCurrentDistinct,
} from "#components/usa-side-navigation/assertions.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "side-navigation",
  startFixtureServer,
});

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. Compare the current parent and
 * grandchild links with the others.
 * Expected: both current links stay at least 300 heavier than every other
 * link.
 */
const expectCurrentVisible = (page) =>
  expectForcedColorsKeepCurrentDistinct(page, "three-levels");

/**
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and a headed browser that follows it. At 1280px and at 320px, Tab through
 * all nine links comparing screenshots before and after each Tab.
 * Expected: every link paints its focus ring color on all four sides.
 */
const expectFocusVisible = (page) =>
  expectFocusPaintedOnEveryLink(page, "three-levels");

describe("installed light palette", () => {
  describe("three-levels variant", () => {
    test("[SN-W01] Current links stay bolder than the others", async () => {
      await withVariantInPalette("light", "three-levels", expectCurrentVisible);
    });

    test("[SN-W02] Keyboard focus stays visible on every link", async () => {
      await withVariantInPalette("light", "three-levels", expectFocusVisible);
    });
  });
});
describe("installed dark palette", () => {
  describe("three-levels variant", () => {
    test("[SN-W01] Current links stay bolder than the others", async () => {
      await withVariantInPalette("dark", "three-levels", expectCurrentVisible);
    });

    test("[SN-W02] Keyboard focus stays visible on every link", async () => {
      await withVariantInPalette("dark", "three-levels", expectFocusVisible);
    });
  });
});
