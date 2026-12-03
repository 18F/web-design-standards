import { describe } from "vitest";
import { createBrowserTest, expect } from "#support/browser.mjs";
import {
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
} from "#support/color.mjs";
import { focusedDescription, isFocused } from "#support/focus.mjs";
import { expectClearOfStickyHeader } from "#support/layout.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import {
  jumpWithEnter,
  linkLabels,
  navLinks,
  titleHeading,
} from "#components/usa-in-page-navigation/navigation.mjs";

// The suite's browser.mjs starts the stock server for every file that
// imports it. This file alone opens the sticky header example, so it alone
// starts a server that compiles that build before any test runs.
const test = createBrowserTest({
  startFixtureServer: () => startFixtureServer({ stickyHeader: true }),
  readySelector: ".usa-in-page-nav-container",
  openFixture: "openInPageNavigation",
});

/**
 * Scenario: on the sticky header example, Tab to the fourth link, press
 * Enter and wait for the scroll to end.
 * Expected: the focused section heading sits below the pinned header with
 * nothing covering it, and its focus ring paints on all four sides with at
 * least 3:1 contrast against what surrounds it.
 */
async function expectJumpedSectionClear(page) {
  const { section } = await jumpWithEnter(page, 3);
  expect(
    await isFocused(section),
    `Enter must move focus to the section heading, not ${await focusedDescription(page)}`,
  ).toBe(true);
  await expectClearOfStickyHeader(section);
  const before = await unfocusedShot(page);
  await expectFocusPaintedOnFocused(page, before);
  await expectFocusRingContrastOnFocused(page);
}

/**
 * Scenario: on the sticky header example, jump to the last section with
 * Enter, then Shift+Tab back through every link and the title.
 * Expected: while the page is scrolled, the sticky navigation keeps each
 * focused link and the title below the pinned header with nothing covering
 * it.
 */
async function expectFocusedLinksClear(page) {
  const links = await navLinks(page).all();
  expect(links.length, "Navigation links").toBe(
    linkLabels["sticky-header"].length,
  );
  await jumpWithEnter(page, links.length - 1);
  for (const target of [...links.reverse(), titleHeading(page)]) {
    await page.keyboard.press("Shift+Tab");
    expect(
      await isFocused(target),
      `Shift+Tab must reach the previous navigation item, not ${await focusedDescription(page)}`,
    ).toBe(true);
    await expectClearOfStickyHeader(target);
  }
}

describe("consumer sticky header example", () => {
  test("[IP-V08] Enter moves focus to a section heading below the sticky header", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("sticky-header");
    await expectJumpedSectionClear(page);
  });

  test("[IP-V09] Focused links stay visible below the sticky header", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("sticky-header");
    await expectFocusedLinksClear(page);
  });
});

/**
 * Negative controls break the sticky header example one way each and prove
 * the sticky header check rejects covered focus.
 * Scenario: the sticky header example with no scroll offset, or with the
 * navigation pinned under the header.
 * Expected: the check rejects the focused element under the header.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: set the navigation's scroll offset to 0 on the sticky header
   * example, so a jump scrolls the heading to the top of the viewport, then
   * run the sticky header check on the jumped section.
   * Expected: the check rejects the heading under the pinned header.
   */
  test("[IP-V08] A jump with no scroll offset fails the sticky header check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("sticky-header");
    await page
      .locator(".usa-in-page-nav")
      .evaluate((aside) => aside.setAttribute("data-scroll-offset", "0"));
    await expect(expectJumpedSectionClear(page)).rejects.toThrow(
      /must be visible and not covered by the sticky header/,
    );
  });

  /**
   * Scenario: pin the navigation at the top of the viewport on the sticky
   * header example, under the header, then run the sticky header check on
   * the focused links.
   * Expected: the check rejects a link under the pinned header.
   */
  test("[IP-V09] A navigation pinned under the header fails the sticky header check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("sticky-header");
    await page.addStyleTag({
      content: ".usa-in-page-nav { top: 0 !important; }",
    });
    await expect(expectFocusedLinksClear(page)).rejects.toThrow(
      /must be visible and not covered by the sticky header/,
    );
  });
});
