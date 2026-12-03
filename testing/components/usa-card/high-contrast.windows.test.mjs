import { afterAll, beforeAll, describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-card/fixture.mjs";
import { desktopContext, fixtureUrl } from "#support/isolation.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import { expectForcedColorsKeepLinks } from "#components/usa-card/cards.mjs";

const windowsContrast = createWindowsContrast({
  component: "card",
  startFixtureServer,
});
const { restorePalette, session } = windowsContrast;
// Each test ceiling is at least 20 times the local headless run of the same
// check with forced colors emulated: 1.9 seconds for the default story, 0.7
// for flag, 1.5 for media and 3.1 for test. With the hooks they add up to
// about 10 minutes, inside the job's 15.
// Apply may take 60 seconds and waiting for the browser 15.
const installHookTimeout = 105000;
// Restore may take 30 seconds.
const restoreHookTimeout = 45000;
const prerequisiteTimeout = 10000;
const linkWalkTimeouts = {
  default: 40000,
  flag: 15000,
  media: 30000,
  test: 65000,
};
// Applying and restoring a palette is the slow part of each run, so each
// describe applies its palette once and its tests share one headed page.
const installPalette = (palette) =>
  windowsContrast.installPalette(palette, {
    prepare: (page) => openVariant(page, "default"),
  });

// The link walk changes the viewport, so each story starts at the desktop
// size.
async function openVariant(page, variant) {
  await page.setViewportSize(desktopContext.viewport);
  const response = await page.goto(
    fixtureUrl(windowsContrast.origin, { variant }),
  );
  // Thrown rather than expected: installPalette opens a story in a hook.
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
 * Scenario: a disposable Windows runner with an installed contrast palette.
 * Sample every card link's edge and label in `variant`, then at 1280px and
 * 320px Tab through every card link comparing screenshots before and after
 * each Tab.
 * Expected: each link's edge is at least 3:1 against the page and its label
 * at least 4.5:1 against its fill, and every link paints its focus ring color
 * on all four sides.
 */
async function expectLinksInPalette(page, variant) {
  await openVariant(page, variant);
  await expectForcedColorsKeepLinks(page, variant);
}

describe("installed light palette", () => {
  beforeAll(() => installPalette("light"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the default story.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[CD-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  describe("default variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.default },
      () => expectLinksInPalette(session.page, "default"),
    );
  });

  describe("flag variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.flag },
      () => expectLinksInPalette(session.page, "flag"),
    );
  });

  describe("media variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.media },
      () => expectLinksInPalette(session.page, "media"),
    );
  });

  describe("test variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.test },
      () => expectLinksInPalette(session.page, "test"),
    );
  });
});

describe("installed dark palette", () => {
  beforeAll(() => installPalette("dark"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the default story.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[CD-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  describe("default variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.default },
      () => expectLinksInPalette(session.page, "default"),
    );
  });

  describe("flag variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.flag },
      () => expectLinksInPalette(session.page, "flag"),
    );
  });

  describe("media variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.media },
      () => expectLinksInPalette(session.page, "media"),
    );
  });

  describe("test variant", () => {
    test(
      "[CD-W01] Card link boundaries, labels and focus rings stay visible",
      { timeout: linkWalkTimeouts.test },
      () => expectLinksInPalette(session.page, "test"),
    );
  });
});
