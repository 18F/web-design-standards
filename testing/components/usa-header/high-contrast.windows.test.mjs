import { afterAll, beforeAll, describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext, fixtureUrl } from "#support/isolation.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  forcedPanelControls,
  siteControls,
  stackedSecondaryLinks,
  submenuLinks,
} from "#components/usa-header/header.mjs";
import {
  expectDesktopFocusPainted,
  expectForcedColorsKeepGraphics,
  expectPanelFocusPainted,
} from "#components/usa-header/assertions.mjs";

const windowsContrast = createWindowsContrast({
  component: "header",
  startFixtureServer,
});
const { restorePalette, session } = windowsContrast;
// Each test ceiling is at least 20 times the local headless run. With the
// hooks they add up to just under 12 minutes, inside the job's 15.
// Apply may take 60 seconds and waiting for the browser 15.
const installHookTimeout = 105000;
// Restore may take 30 seconds.
const restoreHookTimeout = 45000;
const prerequisiteTimeout = 10000;
const graphicsWalkTimeout = 30000;
const desktopFocusWalkTimeout = 60000;
const defaultPanelWalkTimeout = 30000;
const megamenuPanelWalkTimeout = 45000;
const stackedLinksWalkTimeout = 30000;
// Applying and restoring a palette is the slow part of each run, so each
// describe applies its palette once and its tests share one headed page on
// the default header. Reduced motion, as in the browser projects, stops the
// panel's 0.3s slide-in: a screenshot taken while it slides finds the close
// button outside the viewport and the first control in a different place
// before and after Tab.
const installPalette = (palette) =>
  windowsContrast.installPalette(palette, {
    contextOptions: { reducedMotion: "reduce" },
    prepare: (page) => openVariant(page, "default"),
  });
// The checks below change the viewport, so each variant starts at the
// desktop size.
async function openVariant(page, variant) {
  await page.setViewportSize(desktopContext.viewport);
  const response = await page.goto(
    fixtureUrl(windowsContrast.origin, { variant }),
  );
  // Thrown rather than expected: installPalette opens a variant in a hook.
  if (response?.status() !== 200) {
    throw new Error(
      `The ${variant} fixture returned ${response?.status()}, not 200`,
    );
  }
  await page.evaluate(() => document.fonts.ready);
}

const expectBrowserFollowsPalette =
  windowsContrast.expectBrowserStillFollowsPalette;

/**
 * Scenario: a disposable Windows runner with an installed contrast palette,
 * the default and extended megamenu headers. Remove one graphic at a time: the
 * current bar and each submenu icon on desktop, the menu button's text and
 * the close icon in the 800px layout.
 * Expected: each still paints and contrasts at least 3:1 with the system
 * colors behind it, so the current section keeps a non-color cue.
 */
async function expectGraphicsInPalette(page) {
  for (const variant of ["default", "extended-megamenu"]) {
    await openVariant(page, variant);
    await expectForcedColorsKeepGraphics(page);
  }
}

/**
 * Scenario: an installed contrast palette. Tab through the desktop header,
 * opening each submenu, comparing screenshots before and after each Tab onto
 * the site title, a secondary link, the Search button or a submenu link.
 * Expected: each paints its focus ring color on all four sides.
 */
async function expectDesktopFocusInPalette(page) {
  for (const variant of ["default", "extended-megamenu"]) {
    await openVariant(page, variant);
    await expectForcedColorsApplied(page);
    await expectDesktopFocusPainted(
      page,
      variant,
      `${siteControls}, ${submenuLinks}`,
    );
  }
}

/**
 * Scenario: an installed contrast palette, the 800px layout. Open the panel
 * and Tab once around it with each submenu expanded, comparing screenshots
 * before and after each Tab onto a control in the group: the controls other
 * than the search field, close button and stacked secondary links, or those
 * stacked links alone.
 * Expected: each paints its focus ring color on all four sides.
 */
async function expectPanelFocusInPalette(page, variant, selector) {
  await openVariant(page, variant);
  await expectForcedColorsApplied(page);
  await expectPanelFocusPainted(page, variant, selector);
}

describe("installed light palette", () => {
  beforeAll(() => installPalette("light"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the open default header.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[HD-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[HD-W01] The current bar, submenu icons, menu text and close icon stay visible",
    { timeout: graphicsWalkTimeout },
    () => expectGraphicsInPalette(session.page),
  );

  test(
    "[HD-W02] Keyboard focus stays visible on header links and submenus",
    { timeout: desktopFocusWalkTimeout },
    () => expectDesktopFocusInPalette(session.page),
  );

  test(
    "[HD-W02] Keyboard focus stays visible in the open menu panel",
    { timeout: defaultPanelWalkTimeout },
    () =>
      expectPanelFocusInPalette(session.page, "default", forcedPanelControls),
  );

  test(
    "[HD-W02] Keyboard focus stays visible in the open megamenu panel",
    { timeout: megamenuPanelWalkTimeout },
    () =>
      expectPanelFocusInPalette(
        session.page,
        "extended-megamenu",
        forcedPanelControls,
      ),
  );

  /**
   * Scenario: with the installed light contrast palette, Tab once around the
   * extended header's open 800px panel with each submenu expanded, comparing
   * screenshots around each Tab onto a secondary link with another below it.
   * Expected: each such link paints its focus ring color on all four sides, its
   * bottom edge not covered by the next link's backplate.
   */
  test(
    "[HD-W02] Keyboard focus stays visible on a secondary link stacked above another in the open panel",
    {
      timeout: stackedLinksWalkTimeout,
      tags: ["HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS"],
    },
    () =>
      expectPanelFocusInPalette(
        session.page,
        "extended",
        stackedSecondaryLinks,
      ),
  );
});

describe("installed dark palette", () => {
  beforeAll(() => installPalette("dark"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the open default header.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[HD-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[HD-W01] The current bar, submenu icons, menu text and close icon stay visible",
    { timeout: graphicsWalkTimeout },
    () => expectGraphicsInPalette(session.page),
  );

  test(
    "[HD-W02] Keyboard focus stays visible on header links and submenus",
    { timeout: desktopFocusWalkTimeout },
    () => expectDesktopFocusInPalette(session.page),
  );

  test(
    "[HD-W02] Keyboard focus stays visible in the open menu panel",
    { timeout: defaultPanelWalkTimeout },
    () =>
      expectPanelFocusInPalette(session.page, "default", forcedPanelControls),
  );

  test(
    "[HD-W02] Keyboard focus stays visible in the open megamenu panel",
    { timeout: megamenuPanelWalkTimeout },
    () =>
      expectPanelFocusInPalette(
        session.page,
        "extended-megamenu",
        forcedPanelControls,
      ),
  );

  /**
   * Scenario: with the installed dark contrast palette, Tab once around the
   * extended header's open 800px panel with each submenu expanded, comparing
   * screenshots around each Tab onto a secondary link with another below it.
   * Expected: each such link paints its focus ring color on all four sides, its
   * bottom edge not covered by the next link's backplate.
   */
  test(
    "[HD-W02] Keyboard focus stays visible on a secondary link stacked above another in the open panel",
    {
      timeout: stackedLinksWalkTimeout,
      tags: ["HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS"],
    },
    () =>
      expectPanelFocusInPalette(
        session.page,
        "extended",
        stackedSecondaryLinks,
      ),
  );
});
