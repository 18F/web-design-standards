import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  focusedLinkIndex,
  links,
  walkLinks,
} from "#components/usa-side-navigation/sidenav.mjs";

const clicks = recordsOf("sidenavClicks");

/**
 * Scenario: Tab from the sentinel before the side navigation through every
 * link, then once more.
 * Expected: each press reaches the next link in document order, nested links
 * right after their parent, and the last press leaves for the sentinel after
 * the side navigation.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the side navigation through
 * every link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the side navigation.
 */
async function expectReverseTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { key: "Shift+Tab", leave: true });
}

/**
 * Scenario: Tab to each link in turn and press Enter.
 * Expected: each Enter activates the focused link once, and focus stays on
 * it.
 */
async function expectEnterActivates(page, variant) {
  await walkLinks(page, variant, async (index) => {
    await page.keyboard.press("Enter");
    expect(
      await clicks(page),
      `Enter must activate link ${index + 1} once`,
    ).toEqual(Array.from({ length: index + 1 }, (_, link) => link));
    expect(
      await focusedLinkIndex(page),
      `Focus must stay on link ${index + 1}`,
    ).toBe(index);
  });
}

/**
 * Scenario: Tab through every link, observing the page context.
 * Expected: focus alone opens no window and changes neither the URL nor the
 * document.
 */
async function expectFocusKeepsContext(page, variant) {
  await expectNoContextChange(page, () => walkLinks(page, variant));
}

describe("default variant", () => {
  test("[SN-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectTabOrder(page, "default");
  });

  test("[SN-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[SN-K03] Enter activates each focused link once", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectEnterActivates(page, "default");
  });

  test("[SN-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openSideNavigation,
  }) => {
    await observeWindowRequests(page);
    await openSideNavigation("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("one-level variant", () => {
  test("[SN-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectTabOrder(page, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectTabOrder(page, "two-levels");
  });

  test("[SN-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectReverseTabOrder(page, "two-levels");
  });

  test("[SN-K03] Enter activates each focused link once", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectEnterActivates(page, "two-levels");
  });
});

describe("three-levels variant", () => {
  test("[SN-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectTabOrder(page, "three-levels");
  });

  test("[SN-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectReverseTabOrder(page, "three-levels");
  });

  test("[SN-K03] Enter activates each focused link once", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectEnterActivates(page, "three-levels");
  });

  test("[SN-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openSideNavigation,
  }) => {
    await observeWindowRequests(page);
    await openSideNavigation("three-levels");
    await expectFocusKeepsContext(page, "three-levels");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: take the first child link out of the Tab order, then run the
   * Tab order check.
   * Expected: the check rejects the third press, which skips that link.
   */
  test("[SN-K01] A child link out of the Tab order fails the Tab order check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "three-levels")).rejects.toThrow(
      /Tab 3 must reach link 3, "Child link"/,
    );
  });

  /**
   * Scenario: make the second grandchild link swallow Shift+Tab, then run
   * the reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[SN-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page
      .locator(links)
      .nth(5)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "three-levels")).rejects.toThrow(
      /Shift\+Tab 5 must reach link 5, "Grandchild link"/,
    );
  });

  /**
   * Scenario: make the second child link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[SN-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "two-levels")).rejects.toThrow(
      "Enter must activate link 4 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * current grandchild link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[SN-K04] A transient window opened on focus fails the context check", async ({
    page,
    openSideNavigation,
  }) => {
    await observeWindowRequests(page);
    await openSideNavigation("three-levels");
    await openTransientWindowOn(page.locator(links).nth(5), "focus");
    await expect(expectFocusKeepsContext(page, "three-levels")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
