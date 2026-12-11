import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-footer/fixture.mjs";
import { expectFocusPaintedOnFocused } from "#support/color.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext, fixtureUrl } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  contactLinks,
  resizeFooter,
  socialLinks,
} from "#components/usa-footer/footer.mjs";
import {
  expectFocusPaintedOnEveryControl,
  expectFocusRingContrastOn,
} from "#components/usa-footer/assertions.mjs";
import {
  expectChevronsShowState,
  expectFieldBorderContrast,
  expectSocialIconsContrast,
} from "#components/usa-footer/paint.mjs";

const windowsContrast = createWindowsContrast({
  component: "footer",
  startFixtureServer,
});
const { restorePalette, session } = windowsContrast;
// Each test ceiling is at least 20 times the local headless run. With the
// hooks they add up to under 13 minutes, inside the job's 15.
// Apply may take 60 seconds and waiting for the browser 15.
const installHookTimeout = 105000;
// Restore may take 30 seconds.
const restoreHookTimeout = 45000;
const prerequisiteTimeout = 10000;
const graphicsTimeout = 40000;
const desktopFocusWalkTimeout = 110000;
const collapsedFocusWalkTimeout = 50000;
const contactFocusTimeout = 8000;
const socialRingWalkTimeout = 20000;
// Applying and restoring a palette is the slow part of each run, so each
// describe applies its palette once and its tests share one headed page.
// Reduced motion matches the browser projects.
const installPalette = (palette) =>
  windowsContrast.installPalette(palette, {
    contextOptions: { reducedMotion: desktopContext.reducedMotion },
    prepare: (page) => openVariant(page, "big"),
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
 * Scenario: a disposable Windows runner with an installed contrast palette
 * and the big footer. Remove each social icon comparing the pixels, read the
 * sign-up field's border, and at 320px remove each section chevron closed
 * and open.
 * Expected: each icon contrasts at least 3:1 with its link, the border with
 * the form around it and each chevron with its button, pointing right
 * closed and down open.
 */
async function expectGraphicsInPalette(page) {
  await openVariant(page, "big");
  await expectForcedColorsApplied(page);
  await expectSocialIconsContrast(page);
  await expectFieldBorderContrast(page);
  await resizeFooter(page, narrowViewport);
  await expectChevronsShowState(page);
}

/**
 * Scenario: an installed contrast palette. At 1280px, Tab through every
 * control of the default, big and slim footers comparing screenshots before
 * and after each Tab.
 * Expected: each control paints its focus ring color on all four sides.
 */
async function expectDesktopFocusInPalette(page) {
  for (const variant of ["default", "big", "slim"]) {
    await openVariant(page, variant);
    await expectForcedColorsApplied(page);
    await expectFocusPaintedOnEveryControl(page, variant);
  }
}

/**
 * Scenario: an installed contrast palette and the big footer at 320px. Tab
 * through every control, opening each section as Tab reaches its button,
 * comparing screenshots before and after each Tab onto a control other than
 * the phone and email links.
 * Expected: each of those controls, section buttons included, paints its
 * focus ring color on all four sides.
 */
async function expectCollapsedFocusInPalette(page) {
  await openVariant(page, "big");
  await resizeFooter(page, narrowViewport);
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryControl(page, "big", {
    collapsed: true,
    kinds: ["return", "topic", "secondary", "field", "submit", "social"],
  });
}

/**
 * Scenario: an installed contrast palette and the big footer at 320px. Focus
 * the control before the phone link, or before the email link with `email`,
 * then Tab to that link, comparing screenshots before and after the Tab.
 * Windows gives the page a scrollbar that takes width, so the two links wrap
 * onto two lines.
 * Expected: the link paints its focus ring color on all four sides.
 */
async function expectContactFocusInPalette(page, { email = false } = {}) {
  await openVariant(page, "big");
  await resizeFooter(page, narrowViewport);
  await expectForcedColorsApplied(page);
  const links = await page.locator(contactLinks).all();
  expect(links, "Phone and email links").toHaveLength(2);
  const [phone, mail] = links;
  await (email ? phone : page.locator(socialLinks).last()).focus();
  await page.keyboard.press("Tab");
  await expectFocusOn(
    page,
    email ? mail : phone,
    `the ${email ? "email" : "phone"} link`,
  );
  await expectFocusPaintedOnFocused(page, await unfocusedShot(page));
}

/**
 * Scenario: an installed contrast palette and the big footer at 1280px. Tab
 * through the footer, sampling the pixels just inside and just outside each
 * social link's focus ring.
 * Expected: each ring contrasts at least 3:1 with both.
 */
async function expectSocialRingContrastInPalette(page) {
  await openVariant(page, "big");
  await expectForcedColorsApplied(page);
  await expectFocusRingContrastOn(page, "big", ["social"]);
}

describe("installed light palette", () => {
  beforeAll(() => installPalette("light"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the open big footer.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[FT-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[FT-W01] Social icons, section chevrons and the field border stay visible",
    { timeout: graphicsTimeout },
    () => expectGraphicsInPalette(session.page),
  );

  test(
    "[FT-W02] Keyboard focus stays visible on every control",
    { timeout: desktopFocusWalkTimeout },
    () => expectDesktopFocusInPalette(session.page),
  );

  test(
    "[FT-W02] Keyboard focus stays visible on every control but the phone and email links at 320px",
    { timeout: collapsedFocusWalkTimeout },
    () => expectCollapsedFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed light contrast palette and the big footer
   * at 320px, focus the last social link, then Tab to the phone link
   * comparing screenshots before and after the Tab.
   * Expected: the link paints its focus ring color on all four sides.
   */
  test(
    "[FT-W02] Keyboard focus stays visible on the phone link at 320px",
    {
      timeout: contactFocusTimeout,
      tags: ["FT-CONTACT-FOCUS-OBSCURED"],
    },
    () => expectContactFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed light contrast palette and the big footer
   * at 320px, focus the phone link, then Tab to the email link comparing
   * screenshots before and after the Tab.
   * Expected: the link paints its focus ring color on all four sides.
   */
  test(
    "[FT-W02] Keyboard focus stays visible on the email link at 320px",
    { timeout: contactFocusTimeout },
    () => expectContactFocusInPalette(session.page, { email: true }),
  );

  /**
   * Scenario: with the installed light contrast palette, Tab through the big
   * footer sampling the pixels just inside and just outside each social
   * link's focus ring.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-W03] Social link focus rings have at least 3:1 contrast",
    {
      timeout: socialRingWalkTimeout,
      tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST"],
    },
    () => expectSocialRingContrastInPalette(session.page),
  );
});

describe("installed dark palette", () => {
  beforeAll(() => installPalette("dark"), installHookTimeout);
  afterAll(restorePalette, restoreHookTimeout);

  /**
   * Scenario: the palette its describe applied, on the open big footer.
   * Expected: forced colors is active, the browser's Canvas/CanvasText equal
   * the installed Windows window/windowText colors, and the palette has the
   * expected polarity and at least 4.5:1 contrast.
   */
  test(
    "[FT-W00] The installed palette is active and the browser follows it",
    { timeout: prerequisiteTimeout, tags: ["prerequisite"] },
    () =>
      expectBrowserFollowsPalette(
        session.page,
        session.windows,
        session.palette,
      ),
  );

  test(
    "[FT-W01] Social icons, section chevrons and the field border stay visible",
    { timeout: graphicsTimeout },
    () => expectGraphicsInPalette(session.page),
  );

  test(
    "[FT-W02] Keyboard focus stays visible on every control",
    { timeout: desktopFocusWalkTimeout },
    () => expectDesktopFocusInPalette(session.page),
  );

  test(
    "[FT-W02] Keyboard focus stays visible on every control but the phone and email links at 320px",
    { timeout: collapsedFocusWalkTimeout },
    () => expectCollapsedFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed dark contrast palette and the big footer
   * at 320px, focus the last social link, then Tab to the phone link
   * comparing screenshots before and after the Tab.
   * Expected: the link paints its focus ring color on all four sides.
   */
  test(
    "[FT-W02] Keyboard focus stays visible on the phone link at 320px",
    {
      timeout: contactFocusTimeout,
      tags: ["FT-CONTACT-FOCUS-OBSCURED"],
    },
    () => expectContactFocusInPalette(session.page),
  );

  /**
   * Scenario: with the installed dark contrast palette and the big footer
   * at 320px, focus the phone link, then Tab to the email link comparing
   * screenshots before and after the Tab.
   * Expected: the link paints its focus ring color on all four sides.
   */
  test(
    "[FT-W02] Keyboard focus stays visible on the email link at 320px",
    { timeout: contactFocusTimeout },
    () => expectContactFocusInPalette(session.page, { email: true }),
  );

  /**
   * Scenario: with the installed dark contrast palette, Tab through the big
   * footer sampling the pixels just inside and just outside each social
   * link's focus ring.
   * Expected: each ring contrasts at least 3:1 with both.
   */
  test(
    "[FT-W03] Social link focus rings have at least 3:1 contrast",
    {
      timeout: socialRingWalkTimeout,
      tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST"],
    },
    () => expectSocialRingContrastInPalette(session.page),
  );
});
