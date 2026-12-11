import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import { isFocused } from "#support/focus.mjs";
import { links, walkLinks } from "#components/usa-site-alert/site-alert.mjs";

const clicks = recordsOf("siteAlertClicks");

/**
 * Scenario: Tab from the sentinel before the site alert through every link,
 * then once more.
 * Expected: each press reaches the next link in document order, and the last
 * press leaves for the sentinel after the site alert.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the site alert through every
 * link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the site alert.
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
  const all = page.locator(links);
  await walkLinks(page, variant, async (index) => {
    await page.keyboard.press("Enter");
    expect(
      await clicks(page),
      `Enter must activate link ${index + 1} once`,
    ).toEqual(Array.from({ length: index + 1 }, (_, link) => link));
    expect(
      await isFocused(all.nth(index)),
      `Focus must stay on link ${index + 1}`,
    ).toBe(true);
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
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectTabOrder(page, "default");
  });

  test("[SA-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[SA-K03] Enter activates each focused link once", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectEnterActivates(page, "default");
  });

  test("[SA-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openSiteAlert,
  }) => {
    await observeWindowRequests(page);
    await openSiteAlert("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("info variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectTabOrder(page, "info");
  });
});

describe("emergency variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectTabOrder(page, "emergency");
  });
});

describe("emergency-list variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectTabOrder(page, "emergency-list");
  });

  test("[SA-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectReverseTabOrder(page, "emergency-list");
  });

  test("[SA-K03] Enter activates each focused link once", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectEnterActivates(page, "emergency-list");
  });

  test("[SA-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openSiteAlert,
  }) => {
    await observeWindowRequests(page);
    await openSiteAlert("emergency-list");
    await expectFocusKeepsContext(page, "emergency-list");
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectTabOrder(page, "emergency-no-header");
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectTabOrder(page, "emergency-no-icon");
  });
});

describe("emergency-slim variant", () => {
  test("[SA-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectTabOrder(page, "emergency-slim");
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
   * Scenario: take the second link of the emergency list out of the Tab
   * order, then run the Tab order check.
   * Expected: the check rejects the second press, which skips that link.
   */
  test("[SA-K01] A link out of the Tab order fails the Tab order check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "emergency-list")).rejects.toThrow(
      /Tab 2 must reach link 2, "and another link", not button#after-site-alert/,
    );
  });

  /**
   * Scenario: make the second link of the emergency list swallow Shift+Tab,
   * then run the reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[SA-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "emergency-list")).rejects.toThrow(
      /Shift\+Tab 2 must reach link 1, "a link", not a and another link/,
    );
  });

  /**
   * Scenario: make the second link of the emergency list cancel Enter, then
   * run the Enter activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[SA-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "emergency-list")).rejects.toThrow(
      "Enter must activate link 2 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the second
   * link of the emergency list receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[SA-K04] A transient window opened on focus fails the context check", async ({
    page,
    openSiteAlert,
  }) => {
    await observeWindowRequests(page);
    await openSiteAlert("emergency-list");
    await openTransientWindowOn(page.locator(links).nth(1), "focus");
    await expect(
      expectFocusKeepsContext(page, "emergency-list"),
    ).rejects.toThrow(/expected 1 to be \+0/);
  });
});
