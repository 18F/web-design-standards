import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { focusedDescription, isFocused, tabTo } from "#support/focus.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import { settleScroll } from "#support/isolation.mjs";
import {
  aside,
  jumpWithEnter,
  linkLabels,
  navLinks,
  sectionFor,
  tabFromStart,
  titleHeading,
} from "#components/usa-in-page-navigation/navigation.mjs";

const before = "#before-in-page-navigation";
const after = "#after-in-page-navigation";
const focused = (page) => page.locator(":focus");

// Tab presses that walk any page from the button before the navigation to
// the first control after it: the title, eight links and that control, with
// room to spare.
const walkLimit = 12;

// Whether keyboard focus is inside the navigation's aside.
const focusInNavigation = (page) =>
  aside(page).evaluate((element) => element.contains(document.activeElement));

/**
 * Scenario: Tab from the button before the navigation until focus leaves
 * it, recording each focused link's role and name; then Shift+Tab back to
 * the button before it.
 * Expected: Tab reaches every link once, in the order the list shows them,
 * and then leaves the navigation; Shift+Tab leaves it the other way. The
 * title heading may take focus on the way: IP-K05 checks it.
 * Source: https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation
 */
async function expectTabWalksLinksInOrder(page, variant) {
  await page.locator(before).focus();
  const order = [];
  for (let press = 0; press < walkLimit; press += 1) {
    await page.keyboard.press("Tab");
    if (!(await focusInNavigation(page))) break;
    if (await isFocused(titleHeading(page))) continue;
    const { role, name } = await accessibleNode(focused(page));
    order.push(`${role} ${name}`);
  }
  expect(
    (await focusInNavigation(page)) || (await isFocused(page.locator(before))),
    `Tab must leave the navigation forward; focus is on ${await focusedDescription(page)}`,
  ).toBe(false);
  expect(order).toEqual(linkLabels[variant].map((label) => `link ${label}`));
  await tabTo(page, before, { key: "Shift+Tab", limit: walkLimit });
}

/**
 * Scenario: Tab from the button before the navigation through the title
 * and every link until focus leaves the navigation, reading the scroll
 * position at each stop inside it once any scroll ends.
 * Expected: receiving focus scrolls nothing, changes no URL or hash, loads
 * nothing and opens no window. Call observeWindowRequests before the
 * fixture loads.
 */
async function expectFocusChangesNothing(page) {
  await expectNoContextChange(page, async () => {
    await page.locator(before).focus();
    for (;;) {
      await page.keyboard.press("Tab");
      if (!(await focusInNavigation(page))) break;
      expect(
        await settleScroll(page),
        `Scroll position with focus on ${await focusedDescription(page)}`,
      ).toBe(0);
    }
  });
}

/**
 * Scenario: Tab to link `index` and press Enter, then wait for the scroll to
 * end.
 * Expected: focus moves to the heading the link names, the URL hash names
 * that heading's anchor, and the heading lies inside the viewport with
 * nothing covering it.
 * Source: https://designsystem.digital.gov/components/in-page-navigation/
 */
async function expectEnterMovesFocusToSection(page, index) {
  const { link, section } = await jumpWithEnter(page, index);
  expect(
    await isFocused(section),
    `Enter on "${await link.innerText()}" must move focus to its heading, not ${await focusedDescription(page)}`,
  ).toBe(true);
  expect(new URL(page.url()).hash).toBe(await link.getAttribute("href"));
  await expectInViewAndUncovered(section);
}

/**
 * Scenario: jump to section `index` with Enter, then press Tab.
 * Expected: Tab moves on from the section, to `next`, the first control
 * after that heading, not back into the navigation.
 */
async function expectTabContinuesFromSection(page, index, next) {
  await jumpWithEnter(page, index);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(next),
    `Tab after the jump must reach the control after the section; focus is on ${await focusedDescription(page)}`,
  ).toBe(true);
}

/**
 * Scenario: jump to the fourth section with Enter, Tab on to the button
 * after the navigation, then press Shift+Tab.
 * Expected: Shift+Tab returns to the last link, so the heading that took
 * focus for the jump is no longer a Tab stop.
 */
async function expectSectionLeavesTabOrder(page) {
  const { section } = await jumpWithEnter(page, 3);
  await tabTo(page, after, { limit: walkLimit });
  await page.keyboard.press("Shift+Tab");
  expect(
    await isFocused(navLinks(page).last()),
    `Shift+Tab must skip the section heading to the last link; focus is on ${await focusedDescription(page)}`,
  ).toBe(true);
  expect(await isFocused(section)).toBe(false);
}

// Presses Space from the top of the page with nothing focused, waits for the
// scroll to end and returns the scroll position, then scrolls back.
async function spaceScrollWithoutFocus(page) {
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("Space");
  const scrolled = await settleScroll(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await settleScroll(page);
  return scrolled;
}

/**
 * Scenario: press Space from the top of the page with nothing focused; then
 * Tab to the navigation's title heading and press Enter, then Space, waiting
 * for any scroll to end after each key.
 * Expected: Enter scrolls nothing, Space scrolls the page exactly as far as
 * it does with nothing focused, and neither key changes the URL or moves
 * focus off the title: the stop takes no action of its own. Call
 * observeWindowRequests before the fixture loads.
 */
async function expectTitleTakesNoAction(page) {
  const pageScroll = await spaceScrollWithoutFocus(page);
  expect(
    pageScroll,
    "Space with nothing focused must scroll the page",
  ).toBeGreaterThan(0);
  await tabFromStart(page, titleHeading(page));
  await expectNoContextChange(page, async () => {
    for (const [key, expected] of [
      ["Enter", 0],
      ["Space", pageScroll],
    ]) {
      await page.keyboard.press(key);
      expect(
        await settleScroll(page),
        `Scroll position after ${key} on the title`,
      ).toBe(expected);
      expect(
        await isFocused(titleHeading(page)),
        `${key} must leave focus on the title, not ${await focusedDescription(page)}`,
      ).toBe(true);
    }
  });
}

/**
 * Scenario: click the fourth link, wait for the scroll to end, then press
 * Tab.
 * Expected: the heading lies inside the viewport with the hash naming it,
 * and focus is not lost: it is on the link or on the heading, and Tab moves
 * on from there, to the fifth link or to the control after the section.
 */
async function expectClickKeepsFocusOrder(page) {
  const link = navLinks(page).nth(3);
  const section = await sectionFor(link);
  await link.click();
  await settleScroll(page);
  expect(new URL(page.url()).hash).toBe(await link.getAttribute("href"));
  await expectInViewAndUncovered(section);
  const onLink = await isFocused(link);
  expect(
    onLink || (await isFocused(section)),
    `Focus must stay on the link or move to its heading, not ${await focusedDescription(page)}`,
  ).toBe(true);
  await page.keyboard.press("Tab");
  const next = onLink ? navLinks(page).nth(4) : page.locator(after);
  expect(
    await isFocused(next),
    `Tab after the click must move on in order; focus is on ${await focusedDescription(page)}`,
  ).toBe(true);
}

// A test-only defect: the page scrolls to its end the first time the third
// link gains focus.
const scrollOnFocus = (page) =>
  navLinks(page)
    .nth(2)
    .evaluate((link) =>
      link.addEventListener(
        "focus",
        () =>
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: "instant",
          }),
        { once: true },
      ),
    );

// A test-only defect: Enter on the title scrolls smoothly to the fourth
// section.
const smoothScrollOnTitleEnter = (page) =>
  titleHeading(page).evaluate((title) =>
    title.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      document
        .querySelectorAll(".usa-anchor")[3]
        .scrollIntoView({ behavior: "smooth" });
    }),
  );

describe("default variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectTabWalksLinksInOrder(page, "default");
  });

  test("[IP-K02] Focusing the title or a link scrolls and opens nothing", async ({
    page,
    openInPageNavigation,
  }) => {
    await observeWindowRequests(page);
    await openInPageNavigation();
    await expectFocusChangesNothing(page);
  });

  /**
   * Scenario: the third link scrolls the page the first time it gains focus.
   * Expected: the change-on-focus check rejects the scroll position once
   * focus reaches the third link.
   */
  test(
    "[IP-K02] A link that scrolls on focus fails the change-on-focus check",
    { tags: ["control"] },
    async ({ page, openInPageNavigation }) => {
      await observeWindowRequests(page);
      await openInPageNavigation();
      await scrollOnFocus(page);
      await expect(expectFocusChangesNothing(page)).rejects.toThrow(
        /Scroll position with focus on a Nullam sit amet enim/,
      );
    },
  );

  test("[IP-K03] Enter on a link moves focus to its section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectEnterMovesFocusToSection(page, 3);
  });

  test("[IP-K04] Tab after an Enter jump moves on from the section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectTabContinuesFromSection(page, 7, page.locator(after));
  });

  test("[IP-K05] The title takes no action when Enter or Space is pressed", async ({
    page,
    openInPageNavigation,
  }) => {
    await observeWindowRequests(page);
    await openInPageNavigation();
    await expectTitleTakesNoAction(page);
  });

  /**
   * Scenario: Enter on the title starts a smooth scroll to the fourth
   * section, which has not moved the page yet when the key press returns.
   * Expected: the no-action check waits for the scroll and rejects the
   * scroll position after Enter.
   */
  test(
    "[IP-K05] A title that scrolls smoothly on Enter fails the no-action check",
    { tags: ["control"] },
    async ({ page, openInPageNavigation }) => {
      await observeWindowRequests(page);
      await openInPageNavigation();
      await smoothScrollOnTitleEnter(page);
      await expect(expectTitleTakesNoAction(page)).rejects.toThrow(
        /Scroll position after Enter on the title/,
      );
    },
  );

  test("[IP-K06] The section heading leaves the Tab order once focus moves on", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectSectionLeavesTabOrder(page);
  });

  test("[IP-K07] A clicked link keeps focus where Tab moves on in order", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectClickKeepsFocusOrder(page);
  });
});

describe("custom content selector variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-content-selector");
    await expectTabWalksLinksInOrder(page, "custom-content-selector");
  });
});

describe("custom header selector variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectTabWalksLinksInOrder(page, "custom-header-selector");
  });
});

describe("hidden headers variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectTabWalksLinksInOrder(page, "hidden-headers");
  });

  test("[IP-K03] Enter on a link moves focus to its section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectEnterMovesFocusToSection(page, 1);
  });
});

describe("minimum headers variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("minimum-headers");
    await expectTabWalksLinksInOrder(page, "minimum-headers");
  });
});

describe("nested headers variant", () => {
  test("[IP-K01] Tab reaches every link in order and leaves the navigation both ways", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectTabWalksLinksInOrder(page, "nested-headers");
  });

  test("[IP-K03] Enter on a link moves focus to its section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectEnterMovesFocusToSection(page, 1);
  });

  test("[IP-K04] Tab after an Enter jump moves on from the section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectTabContinuesFromSection(
      page,
      1,
      page.getByRole("link", { name: "Visit Florida Keys" }).first(),
    );
  });
});
