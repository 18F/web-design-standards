import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  clicks,
  focusedLinkIndex,
  links,
  walkLinks,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: Tab from the sentinel before the summary box through every link,
 * then once more.
 * Expected: each press reaches the next link in reading order, the two links
 * in one item one after the other, and the last press leaves for the sentinel
 * after the summary box.
 */
async function expectTabOrder(page) {
  await walkLinks(page, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the summary box through every
 * link, then once more.
 * Expected: each press reaches the previous link in reading order, and the
 * last press leaves for the sentinel before the summary box.
 */
async function expectReverseTabOrder(page) {
  await walkLinks(page, undefined, { key: "Shift+Tab", leave: true });
}

/**
 * Scenario: Tab to each link in turn and press Enter.
 * Expected: each Enter activates the focused link once, and focus stays on
 * it.
 */
async function expectEnterActivates(page) {
  await walkLinks(page, async (index) => {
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
async function expectFocusKeepsContext(page) {
  await expectNoContextChange(page, () => walkLinks(page));
}

describe("default variant", () => {
  test("[SB-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectTabOrder(page);
  });

  test("[SB-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectReverseTabOrder(page);
  });

  test("[SB-K03] Enter activates each focused link once", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectEnterActivates(page);
  });

  test("[SB-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openSummaryBox,
  }) => {
    await observeWindowRequests(page);
    await openSummaryBox("default");
    await expectFocusKeepsContext(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: take the "frostbite" link out of the Tab order, then run the
   * Tab order check.
   * Expected: the check rejects the third press, which skips that link.
   */
  test("[SB-K01] A link out of the Tab order fails the Tab order check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page)).rejects.toThrow(
      /Tab 3 must reach link 3, "frostbite"/,
    );
  });

  /**
   * Scenario: make the "hypothermia" link swallow Shift+Tab, then run the
   * reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[SB-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page)).rejects.toThrow(
      /Shift\+Tab 4 must reach link 3, "frostbite"/,
    );
  });

  /**
   * Scenario: make the "home" link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[SB-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(links)
      .nth(4)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page)).rejects.toThrow(
      "Enter must activate link 5 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * "hypothermia" link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[SB-K04] A transient window opened on focus fails the context check", async ({
    page,
    openSummaryBox,
  }) => {
    await observeWindowRequests(page);
    await openSummaryBox("default");
    await openTransientWindowOn(page.locator(links).nth(3), "focus");
    await expect(expectFocusKeepsContext(page)).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
