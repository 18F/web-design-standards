import { afterAll, beforeAll, describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext, fixtureUrl } from "#support/isolation.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectForcedColorsCurrentVisible,
  expectNavigationFocusPainted,
} from "#components/usa-in-page-navigation/paint.mjs";

const windowsContrast = createWindowsContrast({
  component: "in-page-navigation",
  startFixtureServer,
});
const { restorePalette, session } = windowsContrast;
// Each test ceiling is at least 20 times the local headless run: the focus
// walk took 1.2 seconds and the current state check 0.2 seconds. With the
// hooks they add up to under 8 minutes, inside the job's 15.
// Apply may take 60 seconds and waiting for the browser 15.
const installHookTimeout = 105000;
// Restore may take 30 seconds.
const restoreHookTimeout = 45000;
const prerequisiteTimeout = 10000;
const focusWalkTimeout = 30000;
const currentStateTimeout = 10000;
// Applying and restoring a palette is the slow part of each run, so each
// describe applies its palette once and its tests share one headed page.
const installPalette = (palette) =>
  windowsContrast.installPalette(palette, {
    prepare: (page) => openDefault(page),
  });

// Each test starts from a fresh default page at the desktop size, scrolled to
// the top, where the first link is current.
async function openDefault(page) {
  await page.setViewportSize(desktopContext.viewport);
  const response = await page.goto(
    fixtureUrl(windowsContrast.origin, { variant: "default" }),
  );
  // Thrown rather than expected: installPalette opens the page in a hook.
  if (response?.status() !== 200) {
    throw new Error(
      `The default fixture returned ${response?.status()}, not 200`,
    );
  }
  await page.evaluate(() => document.fonts.ready);
}

const expectBrowserFollowsPalette =
  windowsContrast.expectBrowserStillFollowsPalette;

/**
 * Scenario: a disposable Windows runner with an installed contrast palette.
 * Tab from the button before the navigation through the title and every
 * link, comparing screenshots before and after each Tab.
 * Expected: the title and each link paint their focus ring color on all four
 * sides.
 */
async function expectFocusInPalette(page) {
  await openDefault(page);
  await expectForcedColorsApplied(page);
  await expectNavigationFocusPainted(page, "default");
}

/**
 * Scenario: an installed contrast palette. Compare the current link's item
 * with and without its current state.
 * Expected: the current state paints at least 20 pixels that contrast at
 * least 3:1 with the palette colors behind them, so the current link stays
 * apart from the others.
 */
async function expectCurrentInPalette(page) {
  await openDefault(page);
  await expectForcedColorsCurrentVisible(page);
}

describe("installed light palette", () => {
  beforeAll(() => installPalette("light"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the default page.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[IP-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[IP-W01] Keyboard focus stays visible on the title and each link",
    { timeout: focusWalkTimeout },
    () => expectFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed light contrast palette, compare the current
   * link's item on the default page with and without its current state.
   * Expected: the current state paints at least 20 pixels that contrast at
   * least 3:1 with the palette colors behind them.
   */
  test(
    "[IP-W02] The current link stays apart from the others",
    { timeout: currentStateTimeout, tags: ["IP-CURRENT-BAR-FORCED-COLORS"] },
    () => expectCurrentInPalette(session.page),
  );
});

describe("installed dark palette", () => {
  beforeAll(() => installPalette("dark"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the default page.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[IP-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[IP-W01] Keyboard focus stays visible on the title and each link",
    { timeout: focusWalkTimeout },
    () => expectFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed dark contrast palette, compare the current
   * link's item on the default page with and without its current state.
   * Expected: the current state paints at least 20 pixels that contrast at
   * least 3:1 with the palette colors behind them.
   */
  test(
    "[IP-W02] The current link stays apart from the others",
    { timeout: currentStateTimeout, tags: ["IP-CURRENT-BAR-FORCED-COLORS"] },
    () => expectCurrentInPalette(session.page),
  );
});
