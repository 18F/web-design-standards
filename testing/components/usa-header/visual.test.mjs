import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import {
  expectEachTextContrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  expectPaintContrast,
  expectTextContrast,
  paintRemovedBy,
} from "#support/color.mjs";
import { activeMatches, pressTimes } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { imagesSettled } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import {
  allSubmenuButtons,
  closeButton,
  closeControl,
  currentItem,
  layouts,
  menuButton,
  mobileViewport,
  navPanel,
  panelControls,
  searchInput,
  siteControls,
  stackedSecondaryLinks,
  submenuButton,
  submenuFor,
  submenuLinks,
  tabFromStart,
} from "#components/usa-header/header.mjs";
import {
  hideChevrons,
  hideCloseIcon,
  hideCurrentBar,
} from "#components/usa-header/paint.mjs";
import { primaryItems } from "#components/usa-header/fit.mjs";
import {
  expectDesktopFocusPainted,
  expectExpandedMatchesSubmenu,
  expectForcedColorsFocusPainted,
  expectForcedColorsKeepGraphics,
  expectPanelFocusPainted,
  openMobileNavWithKeyboard,
  walkDesktopFocus,
  walkMobileFocus,
} from "#components/usa-header/assertions.mjs";

const searchField = (page) => page.locator(".usa-search input[type=search]");

// In the default header two known focus defects each hit one primary item, so
// the focus checks take those items apart from the rest.
const currentPrimaryItem = ".usa-nav__primary > li > .usa-current";
const lastPrimaryItem = ".usa-nav__primary > li:last-child > :is(a, button)";
const middlePrimaryItems =
  ".usa-nav__primary > li:not(:last-child) > :is(a, button):not(.usa-current)";

// Focus walks Tab through every control and submenu link, taking a
// screenshot or two at each step, and a megamenu variant has 30 or more steps
// in each layout. On the CI runner walks have taken five times as long as
// locally, past the 20 second default. Each ceiling is at least 20 times the
// slowest local run, in Linux WebKit, macOS Chromium or Firefox: under 3
// seconds for one screenshot walk and 5 for the forced-colors walk through
// both layouts.
const focusWalkTimeout = 60000;
const forcedColorsWalkTimeout = 100000;

const allControls = "*";

const hideBarOnItem = (index) =>
  `.usa-nav__primary > li:nth-child(${index + 1}) > :is(a, button)::after { display: none !important; }`;

// The search field on desktop, then in the open panel.
async function expectSearchFieldFocusPainted(page, variant) {
  await expectDesktopFocusPainted(page, variant, searchInput);
  await expectPanelFocusPainted(page, variant, searchInput);
}

/**
 * Scenario: open the first submenu with the keyboard, Tab through its links
 * and once more onto the next navigation item, leaving the submenu open.
 * Expected: the next item's focus ring paints on all four sides.
 */
async function expectFocusRingAfterLeavingOpenSubmenu(page, variant) {
  const button = submenuButton(page, 0);
  await tabFromStart(page, button);
  await page.keyboard.press("Enter");
  await expectExpandedMatchesSubmenu(page, button, true);
  await pressTimes(page, "Tab", layouts[variant].submenuLinks[0]);
  const before = await unfocusedShot(page);
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, primaryItems)).toBe(true);
  await expectFocusPaintedOnFocused(page, before);
}

/**
 * Scenario: Tab through every desktop control and submenu link, then once
 * around the open panel, sampling the pixels just inside and just outside
 * each focus ring.
 * Expected: the ring contrasts at least 3:1 with both: white header,
 * dark submenu and the Search button's own fill.
 */
async function expectFocusRingContrastEverywhere(page, variant) {
  const visit = () => expectFocusRingContrastOnFocused(page);
  await walkDesktopFocus(page, variant, allControls, visit, {
    unfocusedShots: false,
  });
  await page.setViewportSize(mobileViewport);
  await walkMobileFocus(page, variant, allControls, visit, {
    unfocusedShots: false,
  });
}

async function expectHoveredTextContrast(page, locator) {
  expect(await locator.count(), "Items to hover").toBeGreaterThan(0);
  for (const item of await locator.all()) {
    await item.hover();
    await expectTextContrast(item, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: desktop site title, primary items, secondary links and typed
 * search text, idle and hovered; each submenu open with its button and
 * links, idle and hovered; then the menu button and every item in the open
 * panel with its submenus expanded.
 * Expected: all text is at least 4.5:1 against its background.
 */
async function expectTextContrastInEachState(page, variant) {
  const primary = page.locator(primaryItems);
  const secondary = page.locator(".usa-nav__secondary-links a");
  await expectTextContrast(page.locator(".usa-logo__text a"));
  await expectEachTextContrast(primary);
  await expectHoveredTextContrast(page, primary);
  if (layouts[variant].secondary.length) {
    await expectEachTextContrast(secondary);
    await expectHoveredTextContrast(page, secondary);
  }
  await searchField(page).fill("benefits");
  await expectTextContrast(searchField(page), { state: "typed" });
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    await expectTextContrast(button, { state: "open" });
    const links = (await submenuFor(page, button)).locator("a");
    await expectEachTextContrast(links);
    await expectHoveredTextContrast(page, links);
    await button.click();
  }
  await page.setViewportSize(mobileViewport);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await expectTextContrast(menuButton(page));
  await openMobileNavWithKeyboard(page);
  for (const button of await allSubmenuButtons(page)) await button.click();
  await page.mouse.move(0, 0);
  await expectEachTextContrast(
    navPanel(page)
      .locator(":is(a, button):not(.usa-nav__close)")
      .filter({ visible: true }),
  );
}

const fontWeight = (locator) =>
  locator.evaluate((element) => Number(getComputedStyle(element).fontWeight));

// Each primary item other than the current one, with the CSS that hides
// only that item's bar, so a neighbor's bar in the screenshot margin does
// not count.
async function otherPrimaryItems(page) {
  const items = [];
  for (const [index, item] of (
    await page.locator(primaryItems).all()
  ).entries())
    if (!(await item.evaluate((element) => element.matches(".usa-current"))))
      items.push({ item, hideBar: hideBarOnItem(index) });
  expect(items.length, "Primary items besides the current one").toBeGreaterThan(
    0,
  );
  return items;
}

/**
 * Scenario: compare the current primary item with the others on desktop and
 * in the open panel, and compare each submenu button's icon closed and open.
 * Expected: the current item carries a bar the others lack (and bold text in
 * the panel), and an open submenu button shows a different icon shape, so
 * neither state depends on color alone.
 */
async function expectStatesNotColorOnly(page) {
  const bar = await paintRemovedBy(page, currentItem(page), hideCurrentBar);
  expect(bar.count, "The current item's bar must be painted").toBeGreaterThan(
    20,
  );
  for (const { item, hideBar } of await otherPrimaryItems(page))
    expect(
      (await paintRemovedBy(page, item, hideBar)).count,
      `"${await item.innerText()}" must not show the current bar`,
    ).toBe(0);
  for (const button of await allSubmenuButtons(page)) {
    const icon = () =>
      button.evaluate(
        (element) =>
          getComputedStyle(element.querySelector("span"), "::after").maskImage,
      );
    const closed = await icon();
    await button.click();
    await expectExpandedMatchesSubmenu(page, button, true);
    expect(await icon(), "Open and closed icons must differ in shape").not.toBe(
      closed,
    );
    await button.click();
  }
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  await page.mouse.move(0, 0);
  expect(
    (await paintRemovedBy(page, currentItem(page), hideCurrentBar)).count,
    "The current item's bar must be painted in the panel",
  ).toBeGreaterThan(20);
  const currentWeight = await fontWeight(currentItem(page));
  for (const { item, hideBar } of await otherPrimaryItems(page)) {
    expect(
      currentWeight - (await fontWeight(item)),
      "The current item must be bolder than the others",
    ).toBeGreaterThanOrEqual(300);
    expect(
      (await paintRemovedBy(page, item, hideBar)).count,
      `"${await item.innerText()}" must not show the current bar in the panel`,
    ).toBe(0);
  }
}

/**
 * Scenario: remove one graphic at a time and compare the pixels: the current
 * bar, each submenu button's icon closed and open, and the search field
 * border on desktop; the menu button's fill, the close icon and the current
 * bar in the 800px layout.
 * Expected: each graphic contrasts at least 3:1 with what it sits on.
 */
async function expectGraphicsContrast(page) {
  await expectPaintContrast(
    page,
    currentItem(page),
    hideCurrentBar,
    "Current item bar",
  );
  for (const button of await allSubmenuButtons(page)) {
    await expectPaintContrast(
      page,
      button,
      hideChevrons,
      "Closed submenu icon",
      { glyph: true },
    );
    await button.click();
    await imagesSettled(button);
    await expectPaintContrast(page, button, hideChevrons, "Open submenu icon", {
      glyph: true,
    });
    await button.click();
  }
  await expectPaintContrast(
    page,
    searchField(page),
    ".usa-search input { border-color: transparent !important; }",
    "Search field border",
  );
  await page.setViewportSize(mobileViewport);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await expectPaintContrast(
    page,
    menuButton(page),
    ".usa-menu-btn { background-color: transparent !important; color: transparent !important; }",
    "Menu button fill",
  );
  await openMobileNavWithKeyboard(page);
  await page.mouse.move(0, 0);
  await expectPaintContrast(
    page,
    closeButton(page),
    hideCloseIcon,
    "Close icon",
    {
      glyph: true,
    },
  );
  await expectPaintContrast(
    page,
    currentItem(page),
    hideCurrentBar,
    "Current item bar in the panel",
  );
}

describe("default variant", () => {
  test("[HD-V01] Keyboard focus paints a ring on the site title and search button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectDesktopFocusPainted(page, "default", siteControls);
  });

  /**
   * Scenario: Tab onto the default header's search field on desktop, then in the
   * open 800px panel, comparing screenshots before and after each Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectSearchFieldFocusPainted(page, "default");
    },
  );

  test("[HD-V01] Keyboard focus paints a ring on each other primary navigation item", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectDesktopFocusPainted(page, "default", middlePrimaryItems);
  });

  /**
   * Scenario: Tab through the default header on desktop, opening each submenu,
   * comparing screenshots before and after the Tab onto the current primary
   * item.
   * Expected: that item paints its focus ring color on all four sides, its bottom
   * edge not covered by the current bar.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the current primary navigation item",
    { tags: ["HD-CURRENT-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectDesktopFocusPainted(page, "default", currentPrimaryItem);
    },
  );

  /**
   * Scenario: Tab through the default header on desktop, opening each submenu,
   * comparing screenshots before and after the Tab onto the last primary item,
   * beside the search form.
   * Expected: that item paints its focus ring color on all four sides, its right
   * edge not covered by the search form.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the last primary navigation item",
    { tags: ["HD-LAST-NAV-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectDesktopFocusPainted(page, "default", lastPrimaryItem);
    },
  );

  test("[HD-V01] Keyboard focus paints a ring on each submenu link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectDesktopFocusPainted(page, "default", submenuLinks);
  });

  test("[HD-V01] Keyboard focus paints a ring on each other control in the open panel", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectPanelFocusPainted(page, "default", panelControls);
  });

  /**
   * Scenario: Tab once around the default header's open 800px panel until focus
   * wraps to the close button, comparing screenshots before and after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectPanelFocusPainted(page, "default", closeControl);
    },
  );

  /**
   * Scenario: in the default header on desktop, open the first submenu with the
   * keyboard, Tab through its 4 links and once more onto the next primary item.
   * Expected: the next item paints its focus ring color on all four sides, with no
   * open submenu covering its bottom edge.
   */
  test(
    "[HD-V01] Tab out of an open submenu leaves the next item's focus ring whole",
    { tags: ["HD-SUBMENU-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectFocusRingAfterLeavingOpenSubmenu(page, "default");
    },
  );

  test(
    "[HD-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectFocusRingContrastEverywhere(page, "default");
    },
  );

  test("[HD-V03] Header text has at least 4.5:1 contrast in every state", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectTextContrastInEachState(page, "default");
  });

  test("[HD-V04] Current and open states do not rely on color alone", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectStatesNotColorOnly(page);
  });

  test("[HD-V05] Header graphics have at least 3:1 contrast with their background", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectGraphicsContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, open the default header and remove one
   * graphic at a time: the current bar and each submenu icon on desktop, the
   * menu button's text and the close icon in the 800px layout.
   * Expected: each graphic still paints and contrasts at least 3:1 with the
   * system colors behind it.
   */
  test(
    "[HD-V06] Forced colors keep the current bar, icons and menu text visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsKeepGraphics(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the default header on
   * desktop, opening each submenu, then once around the open 800px panel,
   * comparing screenshots before and after each Tab.
   * Expected: the site title, secondary links, search button, submenu links
   * and the panel's other controls paint their focus ring color on all four
   * sides.
   */
  test(
    "[HD-V06] Forced colors keep focus rings on the other links, submenus and panel",
    { tags: ["WEBKIT-FORCED-COLORS"], timeout: forcedColorsWalkTimeout },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsFocusPainted(page, "default");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab onto the default header's search
   * field on desktop, then in the open 800px panel, comparing screenshots
   * before and after each Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await expectSearchFieldFocusPainted(page, "default");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the default header's
   * open 800px panel until focus wraps to the close button, comparing
   * screenshots before and after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(page, "default", closeControl);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the default header on
   * desktop, opening each submenu, comparing screenshots before and after
   * each Tab onto a primary item other than the current and last ones.
   * Expected: each such item paints its focus ring color on all four sides.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on each other primary navigation item",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "default", middlePrimaryItems);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the default header on
   * desktop, opening each submenu, comparing screenshots before and after the
   * Tab onto the current primary item.
   * Expected: that item paints its focus ring color on all four sides, its bottom
   * edge not covered by the current bar.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the current primary navigation item",
    { tags: ["HD-CURRENT-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "default", currentPrimaryItem);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the default header on
   * desktop, opening each submenu, comparing screenshots before and after the
   * Tab onto the last primary item, beside the search form.
   * Expected: that item paints its focus ring color on all four sides, its right
   * edge not covered by the search form.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the last primary navigation item",
    { tags: ["HD-LAST-NAV-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "default", lastPrimaryItem);
    },
  );

  /**
   * Scenario: remove the focus ring from submenu links, then run the focus
   * paint check on them in the desktop header.
   * Expected: the check rejects the first submenu link's missing focus ring.
   */
  test(
    "[HD-V01] A submenu link without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content: ".usa-nav__submenu a:focus { outline: none !important; }",
      });
      await expect(
        expectDesktopFocusPainted(page, "default", submenuLinks),
      ).rejects.toThrow(/Outline style on a/);
    },
  );

  /**
   * Scenario: color the submenu links' focus ring the dark submenu blue, then
   * run the focus paint check on them in the desktop header.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test(
    "[HD-V01] A focus ring the color of the submenu fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__submenu a:focus { outline-color: rgb(22, 46, 81) !important; }",
      });
      await expect(
        expectDesktopFocusPainted(page, "default", submenuLinks),
      ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
    },
  );

  /**
   * Scenario: in the open panel, pull each primary link 8px up over the one
   * above with an opaque background, then run the focus paint check there.
   * Expected: the check rejects the covered edge of the focus ring.
   */
  test(
    "[HD-V01] A panel link covering its neighbor's focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary > li > a { position: relative; z-index: 1; background: white; margin-top: -8px; }",
      });
      await expect(
        expectPanelFocusPainted(page, "default", panelControls),
      ).rejects.toThrow(/edge of the focus ring/);
    },
  );

  /**
   * Scenario: color the site title's focus ring pale blue on the white
   * header, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test(
    "[HD-V02] A pale focus ring on the white header fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-logo a:focus { outline-color: rgb(217, 232, 246) !important; }",
      });
      await expect(
        expectFocusRingContrastEverywhere(page, "default"),
      ).rejects.toThrow(/Focus ring contrast with the color/);
    },
  );

  /**
   * Scenario: color the submenu link text gray-blue on the dark submenu, then
   * run the text contrast check.
   * Expected: the check rejects the link text below 4.5:1.
   */
  test(
    "[HD-V03] Pale submenu link text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content: ".usa-nav__submenu a { color: rgb(80, 100, 130) !important; }",
      });
      await expect(
        expectTextContrastInEachState(page, "default"),
      ).rejects.toThrow(/must contrast at least 4\.5:1 with its background/);
    },
  );

  /**
   * Scenario: hide the current bar, then run the non-color current check.
   * Expected: the check rejects the current item for its missing bar.
   */
  test(
    "[HD-V04] A hidden current bar fails the non-color current check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({ content: hideCurrentBar });
      await expect(expectStatesNotColorOnly(page)).rejects.toThrow(
        "The current item's bar must be painted",
      );
    },
  );

  /**
   * Scenario: draw the current bar under every primary item, then run the
   * non-color current check.
   * Expected: the check rejects the other items for showing the current bar.
   */
  test(
    "[HD-V04] A bar on every item fails the non-color current check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary > li > :is(a, button)::after { content: ''; display: block; position: absolute; left: 1rem; right: 1rem; bottom: 0; height: 4px; background: rgb(0, 94, 162); }",
      });
      await expect(expectStatesNotColorOnly(page)).rejects.toThrow(
        /must not show the current bar/,
      );
    },
  );

  /**
   * Scenario: color the submenu icons near-white on the white header, then
   * run the graphic contrast check.
   * Expected: the check rejects the closed submenu icon's contrast.
   */
  test(
    "[HD-V05] A pale submenu icon fails the graphic contrast check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary button[aria-expanded] span::after { background-color: rgb(220, 222, 224) !important; }",
      });
      await expect(expectGraphicsContrast(page)).rejects.toThrow(
        /Closed submenu icon contrast/,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, hide the submenu icons on the
   * default header, then run the forced-colors graphics check.
   * Expected: the check rejects the missing submenu icon.
   */
  test(
    "[HD-V06] A submenu without icons fails the forced-colors graphics check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: hideChevrons });
      await expect(expectForcedColorsKeepGraphics(page)).rejects.toThrow(
        /Forced-colors submenu icon must be painted/,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the search button's focus
   * ring on the default header, then run the forced-colors focus check.
   * Expected: the check rejects the missing focus ring.
   */
  test(
    "[HD-V06] A missing focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-search button:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsFocusPainted(page, "default"),
      ).rejects.toThrow(/Outline style on button/);
    },
  );
});

describe("megamenu variant", () => {
  test("[HD-V01] Keyboard focus paints a ring on the site title and search button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectDesktopFocusPainted(page, "megamenu", siteControls);
  });

  /**
   * Scenario: Tab onto the megamenu header's search field on desktop,
   * then in the open 800px panel, comparing screenshots before and after each
   * Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectSearchFieldFocusPainted(page, "megamenu");
    },
  );

  test("[HD-V01] Keyboard focus paints a ring on each other primary navigation item", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectDesktopFocusPainted(page, "megamenu", middlePrimaryItems);
  });

  /**
   * Scenario: Tab through the megamenu header on desktop, opening each
   * submenu, comparing screenshots before and after the Tab onto the current
   * primary item.
   * Expected: that item paints its focus ring color on all four sides, its bottom
   * edge not covered by the current bar.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the current primary navigation item",
    { tags: ["HD-CURRENT-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectDesktopFocusPainted(page, "megamenu", currentPrimaryItem);
    },
  );

  /**
   * Scenario: Tab through the megamenu header on desktop, opening each
   * submenu, comparing screenshots before and after the Tab onto the last
   * primary item, beside the search form.
   * Expected: that item paints its focus ring color on all four sides, its right
   * edge not covered by the search form.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the last primary navigation item",
    { tags: ["HD-LAST-NAV-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectDesktopFocusPainted(page, "megamenu", lastPrimaryItem);
    },
  );

  test(
    "[HD-V01] Keyboard focus paints a ring on each submenu link",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectDesktopFocusPainted(page, "megamenu", submenuLinks);
    },
  );

  test(
    "[HD-V01] Keyboard focus paints a ring on each other control in the open panel",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectPanelFocusPainted(page, "megamenu", panelControls);
    },
  );

  /**
   * Scenario: Tab once around the megamenu header's open 800px panel
   * until focus wraps to the close button, comparing screenshots before and
   * after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectPanelFocusPainted(page, "megamenu", closeControl);
    },
  );

  /**
   * Scenario: in the megamenu header on desktop, open the first submenu
   * with the keyboard, Tab through its 12 links and once more onto the next
   * primary item.
   * Expected: the next item paints its focus ring color on all four sides, with no
   * open submenu covering its bottom edge.
   */
  test(
    "[HD-V01] Tab out of an open submenu leaves the next item's focus ring whole",
    { tags: ["HD-SUBMENU-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectFocusRingAfterLeavingOpenSubmenu(page, "megamenu");
    },
  );

  test(
    "[HD-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectFocusRingContrastEverywhere(page, "megamenu");
    },
  );

  test("[HD-V03] Header text has at least 4.5:1 contrast in every state", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectTextContrastInEachState(page, "megamenu");
  });

  test("[HD-V04] Current and open states do not rely on color alone", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectStatesNotColorOnly(page);
  });

  test("[HD-V05] Header graphics have at least 3:1 contrast with their background", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectGraphicsContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, open the megamenu header and remove one
   * graphic at a time: the current bar and each submenu icon on desktop, the
   * menu button's text and the close icon in the 800px layout.
   * Expected: each graphic still paints and contrasts at least 3:1 with the
   * system colors behind it.
   */
  test(
    "[HD-V06] Forced colors keep the current bar, icons and menu text visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsKeepGraphics(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the megamenu header on
   * desktop, opening each submenu, then once around the open 800px panel,
   * comparing screenshots before and after each Tab.
   * Expected: the site title, secondary links, search button, submenu links
   * and the panel's other controls paint their focus ring color on all four
   * sides.
   */
  test(
    "[HD-V06] Forced colors keep focus rings on the other links, submenus and panel",
    { tags: ["WEBKIT-FORCED-COLORS"], timeout: forcedColorsWalkTimeout },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsFocusPainted(page, "megamenu");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab onto the megamenu header's
   * search field on desktop, then in the open 800px panel, comparing
   * screenshots before and after each Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsApplied(page);
      await expectSearchFieldFocusPainted(page, "megamenu");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the megamenu
   * header's open 800px panel until focus wraps to the close button, comparing
   * screenshots before and after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(page, "megamenu", closeControl);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the megamenu header on
   * desktop, opening each submenu, comparing screenshots before and after
   * each Tab onto a primary item other than the current and last ones.
   * Expected: each such item paints its focus ring color on all four sides.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on each other primary navigation item",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "megamenu", middlePrimaryItems);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the megamenu
   * header on desktop, opening each submenu, comparing screenshots before and
   * after the Tab onto the current primary item.
   * Expected: that item paints its focus ring color on all four sides, its bottom
   * edge not covered by the current bar.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the current primary navigation item",
    { tags: ["HD-CURRENT-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "megamenu", currentPrimaryItem);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the megamenu
   * header on desktop, opening each submenu, comparing screenshots before and
   * after the Tab onto the last primary item, beside the search form.
   * Expected: that item paints its focus ring color on all four sides, its right
   * edge not covered by the search form.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the last primary navigation item",
    { tags: ["HD-LAST-NAV-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("megamenu");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "megamenu", lastPrimaryItem);
    },
  );
});

describe("extended variant", () => {
  test("[HD-V01] Keyboard focus paints a ring on the site title, secondary links and search button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectDesktopFocusPainted(page, "extended", siteControls);
  });

  /**
   * Scenario: Tab onto the extended header's search field on desktop, then in
   * the open 800px panel, comparing screenshots before and after each Tab onto
   * it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectSearchFieldFocusPainted(page, "extended");
    },
  );

  test("[HD-V01] Keyboard focus paints a ring on each primary navigation item", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectDesktopFocusPainted(page, "extended", primaryItems);
  });

  test("[HD-V01] Keyboard focus paints a ring on each submenu link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectDesktopFocusPainted(page, "extended", submenuLinks);
  });

  test("[HD-V01] Keyboard focus paints a ring on each other control in the open panel", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectPanelFocusPainted(page, "extended", panelControls);
  });

  /**
   * Scenario: Tab once around the extended header's open 800px panel until
   * focus wraps to the close button, comparing screenshots before and after
   * that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectPanelFocusPainted(page, "extended", closeControl);
    },
  );

  /**
   * Scenario: in the extended header on desktop, open the first submenu with
   * the keyboard, Tab through its 4 links and once more onto the next primary
   * item.
   * Expected: the next item paints its focus ring color on all four sides, with no
   * open submenu covering its bottom edge.
   */
  test(
    "[HD-V01] Tab out of an open submenu leaves the next item's focus ring whole",
    { tags: ["HD-SUBMENU-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectFocusRingAfterLeavingOpenSubmenu(page, "extended");
    },
  );

  test(
    "[HD-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectFocusRingContrastEverywhere(page, "extended");
    },
  );

  test("[HD-V03] Header text has at least 4.5:1 contrast in every state", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectTextContrastInEachState(page, "extended");
  });

  test("[HD-V04] Current and open states do not rely on color alone", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectStatesNotColorOnly(page);
  });

  test("[HD-V05] Header graphics have at least 3:1 contrast with their background", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectGraphicsContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, open the extended header and remove one
   * graphic at a time: the current bar and each submenu icon on desktop, the
   * menu button's text and the close icon in the 800px layout.
   * Expected: each graphic still paints and contrasts at least 3:1 with the
   * system colors behind it.
   */
  test(
    "[HD-V06] Forced colors keep the current bar, icons and menu text visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsKeepGraphics(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the extended header on
   * desktop, opening each submenu, then once around the open 800px panel,
   * comparing screenshots before and after each Tab.
   * Expected: the site title, secondary links, search button, submenu links
   * and the panel's other controls paint their focus ring color on all four
   * sides.
   */
  test(
    "[HD-V06] Forced colors keep focus rings on the other links, submenus and panel",
    { tags: ["WEBKIT-FORCED-COLORS"], timeout: forcedColorsWalkTimeout },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsFocusPainted(page, "extended");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the extended
   * header's open 800px panel with each submenu expanded, comparing screenshots
   * around each Tab onto a secondary link with another below it.
   * Expected: each such link paints its focus ring color on all four sides, its
   * bottom edge not covered by the next link's backplate.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on a secondary link stacked above another in the panel",
    {
      tags: [
        "HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS",
        "WEBKIT-FORCED-COLORS",
      ],
    },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(page, "extended", stackedSecondaryLinks);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab onto the extended header's
   * search field on desktop, then in the open 800px panel, comparing
   * screenshots before and after each Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsApplied(page);
      await expectSearchFieldFocusPainted(page, "extended");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the extended
   * header's open 800px panel until focus wraps to the close button, comparing
   * screenshots before and after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(page, "extended", closeControl);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the extended header on
   * desktop, opening each submenu, comparing screenshots before and after
   * each Tab onto a primary navigation item.
   * Expected: each item paints its focus ring color on all four sides.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on each primary navigation item",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "extended", primaryItems);
    },
  );
});

describe("extended megamenu variant", () => {
  test("[HD-V01] Keyboard focus paints a ring on the site title, secondary links and search button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectDesktopFocusPainted(page, "extended-megamenu", siteControls);
  });

  /**
   * Scenario: Tab onto the extended megamenu header's search field on desktop,
   * then in the open 800px panel, comparing screenshots before and after each
   * Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectSearchFieldFocusPainted(page, "extended-megamenu");
    },
  );

  test("[HD-V01] Keyboard focus paints a ring on each primary navigation item", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectDesktopFocusPainted(page, "extended-megamenu", primaryItems);
  });

  test(
    "[HD-V01] Keyboard focus paints a ring on each submenu link",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectDesktopFocusPainted(page, "extended-megamenu", submenuLinks);
    },
  );

  test(
    "[HD-V01] Keyboard focus paints a ring on each other control in the open panel",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectPanelFocusPainted(page, "extended-megamenu", panelControls);
    },
  );

  /**
   * Scenario: Tab once around the extended megamenu header's open 800px panel
   * until focus wraps to the close button, comparing screenshots before and
   * after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V01] Keyboard focus paints a ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectPanelFocusPainted(page, "extended-megamenu", closeControl);
    },
  );

  /**
   * Scenario: in the extended megamenu header on desktop, open the first
   * submenu with the keyboard, Tab through its 12 links and once more onto the
   * next primary item.
   * Expected: the next item paints its focus ring color on all four sides, with no
   * open submenu covering its bottom edge.
   */
  test(
    "[HD-V01] Tab out of an open submenu leaves the next item's focus ring whole",
    { tags: ["HD-SUBMENU-FOCUS-OBSCURED"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectFocusRingAfterLeavingOpenSubmenu(page, "extended-megamenu");
    },
  );

  test(
    "[HD-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { timeout: focusWalkTimeout },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectFocusRingContrastEverywhere(page, "extended-megamenu");
    },
  );

  test("[HD-V03] Header text has at least 4.5:1 contrast in every state", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectTextContrastInEachState(page, "extended-megamenu");
  });

  test("[HD-V04] Current and open states do not rely on color alone", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectStatesNotColorOnly(page);
  });

  test("[HD-V05] Header graphics have at least 3:1 contrast with their background", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectGraphicsContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, open the extended megamenu header and remove one
   * graphic at a time: the current bar and each submenu icon on desktop, the
   * menu button's text and the close icon in the 800px layout.
   * Expected: each graphic still paints and contrasts at least 3:1 with the
   * system colors behind it.
   */
  test(
    "[HD-V06] Forced colors keep the current bar, icons and menu text visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsKeepGraphics(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the extended megamenu header on
   * desktop, opening each submenu, then once around the open 800px panel,
   * comparing screenshots before and after each Tab.
   * Expected: the site title, secondary links, search button, submenu links
   * and the panel's other controls paint their focus ring color on all four
   * sides.
   */
  test(
    "[HD-V06] Forced colors keep focus rings on the other links, submenus and panel",
    { tags: ["WEBKIT-FORCED-COLORS"], timeout: forcedColorsWalkTimeout },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsFocusPainted(page, "extended-megamenu");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the extended
   * megamenu header's open 800px panel with each submenu expanded, comparing
   * screenshots around each Tab onto a secondary link with another below it.
   * Expected: each such link paints its focus ring color on all four sides, its
   * bottom edge not covered by the next link's backplate.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on a secondary link stacked above another in the panel",
    {
      tags: [
        "HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS",
        "WEBKIT-FORCED-COLORS",
      ],
    },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(
        page,
        "extended-megamenu",
        stackedSecondaryLinks,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab onto the extended megamenu
   * header's search field on desktop, then in the open 800px panel, comparing
   * screenshots before and after each Tab onto it.
   * Expected: the field paints its focus ring color on all four sides in both
   * layouts, its right edge not covered by the Search button.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the search field",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsApplied(page);
      await expectSearchFieldFocusPainted(page, "extended-megamenu");
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab once around the extended
   * megamenu header's open 800px panel until focus wraps to the close button,
   * comparing screenshots before and after that Tab.
   * Expected: the close button paints its focus ring color on all four sides, its
   * right edge not clipped by the panel.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on the close button",
    { tags: ["HD-CLOSE-FOCUS-CLIPPED", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsApplied(page);
      await expectPanelFocusPainted(page, "extended-megamenu", closeControl);
    },
  );

  /**
   * Scenario: with forced colors emulated, Tab through the extended megamenu header on
   * desktop, opening each submenu, comparing screenshots before and after
   * each Tab onto a primary navigation item.
   * Expected: each item paints its focus ring color on all four sides.
   */
  test(
    "[HD-V06] Forced colors keep a focus ring on each primary navigation item",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openHeader }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openHeader("extended-megamenu");
      await expectForcedColorsApplied(page);
      await expectDesktopFocusPainted(page, "extended-megamenu", primaryItems);
    },
  );
});
