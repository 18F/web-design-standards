import { afterAll, beforeAll, describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-breadcrumb/fixture.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext, fixtureUrl } from "#support/isolation.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectIconsContrast,
  expectParentFocusPainted,
} from "#components/usa-breadcrumb/assertions.mjs";

const windowsContrast = createWindowsContrast({
  component: "breadcrumb",
  startFixtureServer,
});
const { restorePalette, session } = windowsContrast;
// Each test ceiling is at least 20 times the local headless run: the focus
// walk at 1280px took 0.33 seconds, the parent link at 320px 0.25 seconds
// and the icon comparison 0.4 seconds. With the hooks they add up to under
// 7 minutes, inside the job's 15.
// Apply may take 60 seconds and waiting for the browser 15.
const installHookTimeout = 105000;
// Restore may take 30 seconds.
const restoreHookTimeout = 45000;
const prerequisiteTimeout = 10000;
const focusTimeout = 10000;
const iconTimeout = 10000;
// Applying and restoring a palette is the slow part of each run, so each
// describe applies its palette once and its tests share one headed page.
const installPalette = (palette) =>
  windowsContrast.installPalette(palette, {
    prepare: (page) => openExample(page, "default"),
  });

// Each test starts from a fresh page of `variant` at the desktop size, where
// the whole trail shows.
async function openExample(page, variant) {
  await page.setViewportSize(desktopContext.viewport);
  const response = await page.goto(
    fixtureUrl(windowsContrast.origin, { variant }),
  );
  // Thrown rather than expected: installPalette opens the page in a hook.
  if (response?.status() !== 200) {
    throw new Error(
      `The ${variant} fixture returned ${response?.status()}, not 200`,
    );
  }
  await page.evaluate(() => document.fonts.ready);
}

const expectBrowserFollowsPalette =
  windowsContrast.expectBrowserStillFollowsPalette;

// The focus checks open the metadata integration, as the forced-colors
// focus checks in visual.test.mjs do: its links are never visited, while the
// stories' empty links point at the test page itself, and a visited link's
// forced-colors focus ring can paint in a color its computed style hides.

/**
 * Scenario: a disposable Windows runner with an installed contrast palette.
 * At 1280px, Tab from the button before the breadcrumb through every link
 * of the metadata integration, comparing screenshots before and after each
 * Tab.
 * Expected: each link paints its focus ring color on all four sides.
 */
async function expectFocusOnEveryLink(page) {
  await openExample(page, "metadata");
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryLink(page, "metadata");
}

/**
 * Scenario: an installed contrast palette. At 320px, where the trail shows
 * only the parent link, Tab from the button before the breadcrumb until
 * focus leaves the metadata integration.
 * Expected: Tab reaches the parent link, and it paints its focus ring color
 * on all four sides.
 */
async function expectFocusOnParentLink(page) {
  await openExample(page, "metadata");
  await expectForcedColorsApplied(page);
  await expectParentFocusPainted(page, "metadata");
}

/**
 * Scenario: an installed contrast palette. On the default story at 1280px
 * hide each separator in turn and compare the pixels, then at 320px hide the
 * back arrow and compare again.
 * Expected: each separator and the back arrow changes at least 20 pixels,
 * and its strongest pixel contrasts at least 3:1 with the palette color
 * beside it.
 */
async function expectIconsInPalette(page) {
  await openExample(page, "default");
  await expectForcedColorsApplied(page);
  await expectIconsContrast(page, "default");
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
    "[BC-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  /**
   * The wrapped lines touch, and the backplate behind the current page's
   * text covers the bottom of each ring.
   * Scenario: with the installed light contrast palette, at 1280px, where
   * the trail wraps onto a second line, Tab through every link of the
   * metadata integration.
   * Expected: each link paints its focus ring color on all four sides, its
   * bottom edge not covered by the backplate behind the current page's text.
   */
  test(
    "[BC-W01] Keyboard focus stays visible on every link at 1280px",
    {
      timeout: focusTimeout,
      tags: ["BC-WRAP-FOCUS-OBSCURED-FORCED-COLORS"],
    },
    () => expectFocusOnEveryLink(session.page),
  );

  test(
    "[BC-W01] Keyboard focus stays visible on the parent link at 320px",
    { timeout: focusTimeout },
    () => expectFocusOnParentLink(session.page),
  );

  /**
   * Scenario: with the installed light contrast palette, hide each separator
   * at 1280px and the back arrow at 320px and compare the pixels.
   * Expected: each icon changes at least 20 pixels, and its strongest pixel
   * contrasts at least 3:1 with the palette color beside it.
   */
  test(
    "[BC-W02] The separators and the back arrow stay visible",
    { timeout: iconTimeout, tags: ["BC-ICON-FORCED-COLORS"] },
    () => expectIconsInPalette(session.page),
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
    "[BC-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  /**
   * The wrapped lines touch, and the backplate behind the current page's
   * text covers the bottom of each ring.
   * Scenario: with the installed dark contrast palette, at 1280px, where the
   * trail wraps onto a second line, Tab through every link of the metadata
   * integration.
   * Expected: each link paints its focus ring color on all four sides, its
   * bottom edge not covered by the backplate behind the current page's text.
   */
  test(
    "[BC-W01] Keyboard focus stays visible on every link at 1280px",
    {
      timeout: focusTimeout,
      tags: ["BC-WRAP-FOCUS-OBSCURED-FORCED-COLORS"],
    },
    () => expectFocusOnEveryLink(session.page),
  );

  test(
    "[BC-W01] Keyboard focus stays visible on the parent link at 320px",
    { timeout: focusTimeout },
    () => expectFocusOnParentLink(session.page),
  );

  /**
   * Scenario: with the installed dark contrast palette, hide each separator
   * at 1280px and the back arrow at 320px and compare the pixels.
   * Expected: each icon changes at least 20 pixels, and its strongest pixel
   * contrasts at least 3:1 with the palette color beside it.
   */
  test(
    "[BC-W02] The separators and the back arrow stay visible",
    { timeout: iconTimeout, tags: ["BC-ICON-FORCED-COLORS"] },
    () => expectIconsInPalette(session.page),
  );
});
