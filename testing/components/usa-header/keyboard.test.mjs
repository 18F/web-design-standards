import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { focusedDescription, isFocused, tabTo } from "#support/focus.mjs";
import {
  allSubmenuButtons,
  headerTabLimit,
  layouts,
  menuButton,
  mobileViewport,
  navPanel,
  submenuFor,
  tabFromStart,
} from "#components/usa-header/header.mjs";
import {
  expectAllSubmenusCollapsed,
  expectExpandedMatchesSubmenu,
  openSubmenuWithKeyboard,
} from "#components/usa-header/assertions.mjs";

// Desktop layout (1280px): the primary navigation shows its submenu buttons
// and the mobile menu button is hidden.

const focused = (page) => page.locator(":focus");
const pageLink = (page) => page.locator("#page-link");

async function expectFocusInside(page, container, description) {
  expect(
    await container.evaluate((element) =>
      element.contains(document.activeElement),
    ),
    `${description}; focus is on ${await focusedDescription(page)}`,
  ).toBe(true);
}

/**
 * Scenario: Tab to each submenu button; Enter opens and closes it, Space
 * opens and closes it, and with it open Tab walks every submenu link in
 * order and Shift+Tab returns to the button.
 * Expected: each key toggles the submenu and aria-expanded together, and
 * every submenu link receives focus.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
 */
async function expectKeysOperateEachSubmenu(page, variant) {
  for (const [index, count] of layouts[variant].submenuLinks.entries()) {
    const button = await openSubmenuWithKeyboard(page, index);
    await page.keyboard.press("Enter");
    await expectExpandedMatchesSubmenu(page, button, false);
    await page.keyboard.press("Space");
    await expectExpandedMatchesSubmenu(page, button, true);
    const links = (await submenuFor(page, button)).locator("a");
    expect(await links.count()).toBe(count);
    for (const link of await links.all()) {
      await page.keyboard.press("Tab");
      expect(
        await isFocused(link),
        `Tab must reach "${await link.innerText()}", not ${await focusedDescription(page)}`,
      ).toBe(true);
    }
    await tabTo(page, button, { key: "Shift+Tab", limit: count });
    await expectExpandedMatchesSubmenu(page, button, true);
    await page.keyboard.press("Space");
    await expectExpandedMatchesSubmenu(page, button, false);
  }
}

/**
 * Scenario: open each submenu with Enter, Tab to its last link and press
 * Escape; then open it again and press Escape on the button itself.
 * Expected: Escape closes the submenu both times and focus is on its button.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
 */
async function expectEscapeClosesAndReturnsFocus(page, variant) {
  for (const [index, count] of layouts[variant].submenuLinks.entries()) {
    const button = await openSubmenuWithKeyboard(page, index);
    const submenu = await submenuFor(page, button);
    for (let press = 0; press < count; press += 1)
      await page.keyboard.press("Tab");
    await expectFocusInside(page, submenu, "Tab must stay in the submenu");
    await page.keyboard.press("Escape");
    await expectExpandedMatchesSubmenu(page, button, false);
    expect(
      await isFocused(button),
      `Escape must return focus to the submenu button, not ${await focusedDescription(page)}`,
    ).toBe(true);
    await page.keyboard.press("Enter");
    await expectExpandedMatchesSubmenu(page, button, true);
    await page.keyboard.press("Escape");
    await expectExpandedMatchesSubmenu(page, button, false);
    expect(await isFocused(button)).toBe(true);
  }
}

/**
 * Scenario: with each submenu open in turn, Tab from its button through its
 * links and on until focus leaves the header; then Shift+Tab from the page
 * link back out past the top of the header.
 * Expected: Tab reaches the page link after the header with every submenu
 * closed, and Shift+Tab reaches the button before the header.
 */
async function expectTabLeavesHeaderBothWays(page, variant) {
  for (const index of layouts[variant].submenuLinks.keys()) {
    await openSubmenuWithKeyboard(page, index);
    await tabTo(page, pageLink(page), { limit: headerTabLimit });
    await expectAllSubmenusCollapsed(page);
  }
  await tabTo(page, page.locator("#before-header"), {
    key: "Shift+Tab",
    limit: headerTabLimit,
  });
  await expectAllSubmenusCollapsed(page);
}

/**
 * Scenario: Tab from the button before the header until focus reaches the
 * page content, recording each focused control's role and name.
 * Expected: site title, primary items left to right, secondary links, search
 * field, Search button, then the page: the order the header reads in.
 */
async function expectTabOrderFollowsLayout(page, variant) {
  const { primary, secondary } = layouts[variant];
  const expected = [
    "link <Project title>",
    ...primary.map((label) =>
      label === "<Simple link>" ? `link ${label}` : `button ${label}`,
    ),
    ...secondary.map((label) => `link ${label}`),
    "searchbox Search",
    "button Search",
    "link Page link",
  ];
  await page.locator("#before-header").focus();
  const order = [];
  for (let step = 0; step < expected.length; step += 1) {
    await page.keyboard.press("Tab");
    const { role, name } = await accessibleNode(focused(page));
    order.push(`${role} ${name}`);
  }
  expect(order).toEqual(expected);
}

// An open megamenu covers the page heading, so this clicks the lowest point
// on the left edge of the viewport that the header does not cover.
async function clickOutsideHeader(page) {
  const point = await page.evaluate(() => {
    const header = document.querySelector(".usa-header");
    for (let y = window.innerHeight - 5; y > 0; y -= 20) {
      const element = document.elementFromPoint(5, y);
      if (element && !header.contains(element)) return { x: 5, y };
    }
    return null;
  });
  expect(point, "Some of the page must show outside the header").not.toBeNull();
  await page.mouse.click(point.x, point.y);
}

/**
 * Scenario: click the first submenu button, click the second, then click the
 * page outside the header.
 * Expected: opening the second submenu closes the first, clicking outside
 * closes the second, and aria-expanded tracks each change.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
 */
async function expectOneSubmenuAtATime(page) {
  const [first, second] = await allSubmenuButtons(page);
  await first.click();
  await expectExpandedMatchesSubmenu(page, first, true);
  await second.click();
  await expectExpandedMatchesSubmenu(page, first, false);
  await expectExpandedMatchesSubmenu(page, second, true);
  await clickOutsideHeader(page);
  await expectAllSubmenusCollapsed(page);
}

/**
 * Scenario: Tab through every header control on desktop, then Tab to the
 * mobile menu button at 800px.
 * Expected: receiving focus opens no submenu or menu, loads nothing, opens
 * no window, and leaves focus where Tab put it. Call observeWindowRequests
 * before the fixture loads.
 */
async function expectFocusChangesNothing(page) {
  await expectNoContextChange(page, async () => {
    await page.locator("#before-header").focus();
    await page.keyboard.press("Tab");
    while (!(await isFocused(pageLink(page)))) {
      await expectFocusInside(
        page,
        page.locator(".usa-header"),
        "Tab must move through the header",
      );
      await expectAllSubmenusCollapsed(page);
      await page.keyboard.press("Tab");
    }
    await page.setViewportSize(mobileViewport);
    await tabFromStart(page, menuButton(page));
    expect(await navPanel(page).isVisible()).toBe(false);
  });
}

/**
 * Scenario: Tab to the header search field and type a query, then Tab to
 * the Search button and press Enter.
 * Expected: typing changes only the field's value, with no navigation, window
 * or focus move; the Search button submits the query. Call
 * observeWindowRequests before the fixture loads.
 */
async function expectSearchSubmitsOnlyOnRequest(page) {
  const field = page.locator(".usa-search input[type=search]");
  await expectNoContextChange(page, async () => {
    await tabFromStart(page, field);
    await page.keyboard.type("benefits");
    expect(await field.inputValue()).toBe("benefits");
    expect(await isFocused(field)).toBe(true);
  });
  await page.keyboard.press("Tab");
  expect(await isFocused(page.locator(".usa-search button[type=submit]"))).toBe(
    true,
  );
  await Promise.all([
    page.waitForURL(/[?&]search=benefits/),
    page.keyboard.press("Enter"),
  ]);
}

describe("default variant", () => {
  test("[HD-K01] Enter and Space open and close each submenu and Tab reaches every link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectKeysOperateEachSubmenu(page, "default");
  });

  test("[HD-K02] Escape closes a submenu and returns focus to its button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectEscapeClosesAndReturnsFocus(page, "default");
  });

  test("[HD-K03] Tab and Shift+Tab leave the header with a submenu open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectTabLeavesHeaderBothWays(page, "default");
  });

  test("[HD-K04] Tab order follows the header layout", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectTabOrderFollowsLayout(page, "default");
  });

  test("[HD-K05] Only one submenu stays open and clicking outside closes it", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectOneSubmenuAtATime(page);
  });

  test("[HD-K06] Focusing a control opens nothing", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("default");
    await expectFocusChangesNothing(page);
  });

  test("[HD-K07] Typing in search does not submit and the Search button does", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("default");
    await expectSearchSubmitsOnlyOnRequest(page);
  });
});

describe("megamenu variant", () => {
  test("[HD-K01] Enter and Space open and close each submenu and Tab reaches every link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectKeysOperateEachSubmenu(page, "megamenu");
  });

  test("[HD-K02] Escape closes a submenu and returns focus to its button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectEscapeClosesAndReturnsFocus(page, "megamenu");
  });

  test("[HD-K03] Tab and Shift+Tab leave the header with a submenu open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectTabLeavesHeaderBothWays(page, "megamenu");
  });

  test("[HD-K04] Tab order follows the header layout", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectTabOrderFollowsLayout(page, "megamenu");
  });

  test("[HD-K05] Only one submenu stays open and clicking outside closes it", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectOneSubmenuAtATime(page);
  });
});

describe("extended variant", () => {
  test("[HD-K01] Enter and Space open and close each submenu and Tab reaches every link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectKeysOperateEachSubmenu(page, "extended");
  });

  test("[HD-K02] Escape closes a submenu and returns focus to its button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectEscapeClosesAndReturnsFocus(page, "extended");
  });

  test("[HD-K03] Tab and Shift+Tab leave the header with a submenu open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectTabLeavesHeaderBothWays(page, "extended");
  });

  test("[HD-K04] Tab order follows the header layout", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectTabOrderFollowsLayout(page, "extended");
  });

  test("[HD-K05] Only one submenu stays open and clicking outside closes it", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectOneSubmenuAtATime(page);
  });

  test("[HD-K06] Focusing a control opens nothing", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("extended");
    await expectFocusChangesNothing(page);
  });

  test("[HD-K07] Typing in search does not submit and the Search button does", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("extended");
    await expectSearchSubmitsOnlyOnRequest(page);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-K01] Enter and Space open and close each submenu and Tab reaches every link", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectKeysOperateEachSubmenu(page, "extended-megamenu");
  });

  test("[HD-K02] Escape closes a submenu and returns focus to its button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectEscapeClosesAndReturnsFocus(page, "extended-megamenu");
  });

  test("[HD-K03] Tab and Shift+Tab leave the header with a submenu open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectTabLeavesHeaderBothWays(page, "extended-megamenu");
  });

  test("[HD-K04] Tab order follows the header layout", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectTabOrderFollowsLayout(page, "extended-megamenu");
  });

  test("[HD-K05] Only one submenu stays open and clicking outside closes it", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectOneSubmenuAtATime(page);
  });
});
