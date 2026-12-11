import { expect } from "vitest";
import {
  expectFocusPaintedOnFocused,
  expectPaintContrast,
} from "#support/color.mjs";
import {
  activeMatches,
  focusedDescription,
  isFocused,
} from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { imagesSettled } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import {
  allSubmenuButtons,
  closeButton,
  currentItem,
  forcedPanelControls,
  layouts,
  menuButton,
  mobileViewport,
  navPanel,
  siteControls,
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

// Tabs to the menu button, presses Enter and expects the open panel with
// focus on its close button.
export async function openMobileNavWithKeyboard(page) {
  await tabFromStart(page, menuButton(page));
  await page.keyboard.press("Enter");
  await expectMobileNavOpen(page);
}

// The panel shows, with focus on its close button.
export async function expectMobileNavOpen(page) {
  await expect.poll(() => navPanel(page).isVisible()).toBe(true);
  expect(await navPanel(page).getAttribute("class")).toContain("is-visible");
  expect(
    await isFocused(closeButton(page)),
    `Opening the menu must focus the close button, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

// The panel is hidden and the page is no longer in its open state.
export async function expectMobileNavClosed(page) {
  await expect.poll(() => navPanel(page).isVisible()).toBe(false);
  expect(
    await page.evaluate(() =>
      document.body.classList.contains("usa-js-mobile-nav--active"),
    ),
  ).toBe(false);
}

// Opens `variant` in the 800px layout with the panel closed.
export async function openMobileHeader(page, openHeader, variant) {
  await page.setViewportSize(mobileViewport);
  await openHeader(variant);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await expectMobileNavClosed(page);
}

// Tabs to submenu button `index` and opens it with Enter.
export async function openSubmenuWithKeyboard(page, index) {
  const button = submenuButton(page, index);
  await tabFromStart(page, button);
  await expectExpandedMatchesSubmenu(page, button, false);
  await page.keyboard.press("Enter");
  await expectExpandedMatchesSubmenu(page, button, true);
  return button;
}

// The button's aria-controls names one submenu, and its aria-expanded
// matches both `expanded` and whether the submenu shows.
export async function expectExpandedMatchesSubmenu(page, button, expanded) {
  const submenu = await submenuFor(page, button);
  expect(await submenu.count(), "aria-controls must name one submenu").toBe(1);
  expect(await button.getAttribute("aria-expanded")).toBe(String(expanded));
  expect(
    await submenu.isVisible(),
    `Submenu visibility must match aria-expanded=${expanded}`,
  ).toBe(expanded);
}

// Every submenu button reports collapsed and hides its submenu.
export async function expectAllSubmenusCollapsed(page) {
  for (const button of await allSubmenuButtons(page))
    await expectExpandedMatchesSubmenu(page, button, false);
}

const sum = (values) => values.reduce((total, value) => total + value, 0);

const controlCount = (variant) => {
  const { primary, secondary, submenuLinks: links } = layouts[variant];
  return 1 + primary.length + secondary.length + 2 + sum(links);
};

// What the next Tab step needs: open a collapsed submenu, or close an open
// one after its last link.
const focusedStep = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (element.matches(".usa-nav__primary > li > button[aria-expanded=false]"))
      return "open-submenu";
    const links = element.closest(".usa-nav__submenu")?.querySelectorAll("a");
    if (links?.[links.length - 1] === element) return "close-submenu";
    return "continue";
  });

const focusedExpanded = (page) =>
  page.locator(":focus").getAttribute("aria-expanded");

// Tabs from the button before the header to the page link. Each submenu
// opens with Enter when its button takes focus and closes with Escape after
// its last link, so an open submenu never overlaps the next item. Calls
// `visit` with an unfocused screenshot from before the Tab for each focused
// control that matches `selector`. A screenshot is most of a step's time, so
// a `visit` that reads only the focused state passes
// `{ unfocusedShots: false }` and gets none.
export async function walkDesktopFocus(
  page,
  variant,
  selector,
  visit,
  { unfocusedShots = true } = {},
) {
  const expected = controlCount(variant);
  await page.locator("#before-header").focus();
  let visited = 0;
  let checked = 0;
  for (let step = 0; step <= expected; step += 1) {
    const before = unfocusedShots ? await unfocusedShot(page) : undefined;
    await page.keyboard.press("Tab");
    if (await isFocused(page.locator("#page-link"))) break;
    visited += 1;
    if (await activeMatches(page, selector)) {
      checked += 1;
      await visit(before);
    }
    const next = await focusedStep(page);
    if (next === "open-submenu") {
      await page.keyboard.press("Enter");
      await expect.poll(() => focusedExpanded(page)).toBe("true");
    } else if (next === "close-submenu") {
      await page.keyboard.press("Escape");
      await expect.poll(() => focusedExpanded(page)).toBe("false");
    }
  }
  expect(visited, "Every header control and submenu link").toBe(expected);
  expect(checked, `Controls matching ${selector}`).toBeGreaterThan(0);
}

// Opens the panel, then Tabs once around it, expanding each submenu as its
// button takes focus, until focus wraps to the close button. Calls `visit`
// like walkDesktopFocus.
export async function walkMobileFocus(
  page,
  variant,
  selector,
  visit,
  { unfocusedShots = true } = {},
) {
  const expected = controlCount(variant);
  await openMobileNavWithKeyboard(page);
  let visited = 0;
  let checked = 0;
  for (let step = 0; step < expected; step += 1) {
    const before = unfocusedShots ? await unfocusedShot(page) : undefined;
    await page.keyboard.press("Tab");
    visited += 1;
    if (await activeMatches(page, selector)) {
      checked += 1;
      await visit(before);
    }
    if (await isFocused(closeButton(page))) break;
    if ((await focusedStep(page)) === "open-submenu") {
      await page.keyboard.press("Enter");
      await expect.poll(() => focusedExpanded(page)).toBe("true");
    }
  }
  expect(await isFocused(closeButton(page))).toBe(true);
  expect(visited, "Every panel control and submenu link").toBe(expected);
  expect(checked, `Controls matching ${selector}`).toBeGreaterThan(0);
}

/**
 * Scenario: Tab through the desktop header, opening each submenu, comparing
 * screenshots before and after each Tab onto a control in the group.
 * Expected: each control in the group paints its focus ring color on all four
 * sides.
 */
export const expectDesktopFocusPainted = (page, variant, selector) =>
  walkDesktopFocus(page, variant, selector, (before) =>
    expectFocusPaintedOnFocused(page, before),
  );

/**
 * Scenario: in the 800px layout, open the panel and Tab once around it with
 * each submenu expanded, comparing screenshots before and after each Tab
 * onto a control in the group.
 * Expected: each control in the group, including the close button at the
 * viewport's edge, paints its focus ring color on all four sides.
 */
export async function expectPanelFocusPainted(page, variant, selector) {
  await page.setViewportSize(mobileViewport);
  await walkMobileFocus(page, variant, selector, (before) =>
    expectFocusPaintedOnFocused(page, before),
  );
}

/**
 * Scenario: emulate forced colors, then remove one graphic at a time: the
 * current bar and each submenu icon on desktop, the menu button's text and
 * the close icon in the 800px layout.
 * Expected: each still paints and contrasts at least 3:1 with the system
 * colors behind it.
 */
export async function expectForcedColorsKeepGraphics(page) {
  await expectForcedColorsApplied(page);
  await expectPaintContrast(
    page,
    currentItem(page),
    hideCurrentBar,
    "Forced-colors current item bar",
  );
  for (const button of await allSubmenuButtons(page))
    await expectPaintContrast(
      page,
      button,
      hideChevrons,
      "Forced-colors submenu icon",
      { glyph: true },
    );
  await page.setViewportSize(mobileViewport);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await expectPaintContrast(
    page,
    menuButton(page),
    ".usa-menu-btn { visibility: hidden !important; }",
    "Forced-colors menu button text",
    { glyph: true },
  );
  await openMobileNavWithKeyboard(page);
  await page.mouse.move(0, 0);
  await imagesSettled(closeButton(page));
  await expectPaintContrast(
    page,
    closeButton(page),
    hideCloseIcon,
    "Forced-colors close icon",
    { glyph: true },
  );
}

// Focus paint under emulated forced colors: the site title, secondary links, search button and submenu links
// on desktop, then the open panel apart from the search field, close button
// and stacked secondary links.
export async function expectForcedColorsFocusPainted(page, variant) {
  await expectForcedColorsApplied(page);
  await expectDesktopFocusPainted(
    page,
    variant,
    `${siteControls}, ${submenuLinks}`,
  );
  await expectPanelFocusPainted(page, variant, forcedPanelControls);
}
