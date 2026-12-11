import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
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
} from "#components/usa-breadcrumb/breadcrumb.mjs";

const clicks = recordsOf("breadcrumbClicks");

/**
 * Scenario: at 1280px, where the whole trail shows, Tab from the sentinel
 * before the breadcrumb through every link, then once more.
 * Expected: each press reaches the next link in document order, from Home
 * down, and the last press leaves for the sentinel after the breadcrumb. The
 * current page is plain text and takes no focus.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: at 1280px, Shift+Tab from the sentinel after the breadcrumb
 * through every link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the breadcrumb.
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
  test("[BC-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectTabOrder(page, "default");
  });

  test("[BC-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[BC-K03] Enter activates each focused link once", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectEnterActivates(page, "default");
  });

  test("[BC-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openBreadcrumb,
  }) => {
    await observeWindowRequests(page);
    await openBreadcrumb("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("truncate variant", () => {
  test("[BC-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectTabOrder(page, "truncate");
  });

  test("[BC-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectReverseTabOrder(page, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectTabOrder(page, "metadata");
  });

  test("[BC-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectReverseTabOrder(page, "metadata");
  });

  test("[BC-K03] Enter activates each focused link once", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectEnterActivates(page, "metadata");
  });

  test("[BC-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openBreadcrumb,
  }) => {
    await observeWindowRequests(page);
    await openBreadcrumb("metadata");
    await expectFocusKeepsContext(page, "metadata");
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
   * Scenario: take the "Federal Contracting" link out of the Tab order, then
   * run the Tab order check.
   * Expected: the check rejects the second press, which skips that link.
   */
  test("[BC-K01] A link out of the Tab order fails the Tab order check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "default")).rejects.toThrow(
      /Tab 2 must reach link 2, "Federal Contracting"/,
    );
  });

  /**
   * Scenario: make the "Contracting assistance programs" link swallow
   * Shift+Tab, then run the reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[BC-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "default")).rejects.toThrow(
      /Shift\+Tab 2 must reach link 2, "Federal Contracting"/,
    );
  });

  /**
   * Scenario: make the "Federal Contracting" link cancel Enter, then run the
   * Enter activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[BC-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "default")).rejects.toThrow(
      "Enter must activate link 2 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * "Contracting assistance programs" link receives focus, then run the
   * context check.
   * Expected: the check rejects the window request.
   */
  test("[BC-K04] A transient window opened on focus fails the context check", async ({
    page,
    openBreadcrumb,
  }) => {
    await observeWindowRequests(page);
    await openBreadcrumb("default");
    await openTransientWindowOn(page.locator(links).nth(2), "focus");
    await expect(expectFocusKeepsContext(page, "default")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
