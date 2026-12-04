import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-step-indicator/fixture.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import { inBothLayouts } from "#components/usa-step-indicator/steps.mjs";
import {
  expectCompletedPaintedApart,
  expectEachBarPainted,
  expectEachCirclePainted,
} from "#components/usa-step-indicator/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "step-indicator",
  startFixtureServer,
});

/**
 * Under an installed Windows high contrast palette, every segment bar of the
 * default story paints at least 20 pixels contrasting at least 3:1 with the
 * page, at 1280px and again at 320px.
 */
async function expectBarsInPalette(palette) {
  await withVariantInPalette(palette, "default", (page) =>
    inBothLayouts(page, () => expectEachBarPainted(page, "default")),
  );
}

/**
 * Under an installed Windows high contrast palette, every counter circle of
 * the counters story paints at least 20 pixels contrasting at least 3:1 with
 * what is behind it, at 1280px.
 */
async function expectCirclesInPalette(palette) {
  await withVariantInPalette(palette, "counters", (page) =>
    expectEachCirclePainted(page, "counters"),
  );
}

/**
 * Under an installed Windows high contrast palette, the first completed
 * segment of the default story paints its completed status in at least 20
 * pixels contrasting at least 3:1 with what shows without it, at 1280px and
 * again at 320px.
 */
async function expectCompletedApartInPalette(palette) {
  await withVariantInPalette(palette, "default", (page) =>
    inBothLayouts(page, () => expectCompletedPaintedApart(page)),
  );
}

describe("installed light palette", () => {
  /**
   * _usa-step-indicator.scss draws each bar as an ::after background color
   * with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, open the default story and compare each segment with and
   * without its bar at 1280px and 320px.
   * Expected: OS and browser palettes agree, and every bar paints at least 20
   * pixels contrasting at least 3:1 with the page.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W01] Every segment bar stays visible at 1280px and 320px",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectBarsInPalette("light");
    },
  );

  /**
   * _usa-step-indicator.scss draws each counter circle as an ::before
   * background color and box shadow with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, open the counters story at 1280px and compare each counter with
   * and without its circle fill and rings.
   * Expected: OS and browser palettes agree, and every circle paints at least
   * 20 pixels contrasting at least 3:1 with what is behind it.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W02] Every counter circle stays visible",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectCirclesInPalette("light");
    },
  );

  /**
   * _usa-step-indicator.scss tells completed steps from steps not completed
   * by bar and circle colors alone, with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, open the default story and compare the first completed segment
   * with and without its completed status at 1280px and 320px.
   * Expected: OS and browser palettes agree, and the completed status paints
   * at least 20 pixels contrasting at least 3:1 with what shows without it.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W03] Completed steps stay apart from not completed steps at 1280px and 320px",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectCompletedApartInPalette("light");
    },
  );
});

describe("installed dark palette", () => {
  /**
   * _usa-step-indicator.scss draws each bar as an ::after background color
   * with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, open the default story and compare each segment with and
   * without its bar at 1280px and 320px.
   * Expected: OS and browser palettes agree, and every bar paints at least 20
   * pixels contrasting at least 3:1 with the page.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W01] Every segment bar stays visible at 1280px and 320px",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectBarsInPalette("dark");
    },
  );

  /**
   * _usa-step-indicator.scss draws each counter circle as an ::before
   * background color and box shadow with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, open the counters story at 1280px and compare each counter with
   * and without its circle fill and rings.
   * Expected: OS and browser palettes agree, and every circle paints at least
   * 20 pixels contrasting at least 3:1 with what is behind it.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W02] Every counter circle stays visible",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectCirclesInPalette("dark");
    },
  );

  /**
   * _usa-step-indicator.scss tells completed steps from steps not completed
   * by bar and circle colors alone, with no forced-colors rule.
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, open the default story and compare the first completed segment
   * with and without its completed status at 1280px and 320px.
   * Expected: OS and browser palettes agree, and the completed status paints
   * at least 20 pixels contrasting at least 3:1 with what shows without it.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-W03] Completed steps stay apart from not completed steps at 1280px and 320px",
    {
      timeout: installedPaletteTimeout,
      tags: ["SI-SEGMENTS-FORCED-COLORS"],
    },
    async () => {
      await expectCompletedApartInPalette("dark");
    },
  );
});
