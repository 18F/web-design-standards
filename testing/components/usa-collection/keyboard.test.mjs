import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  activations,
  focusedLinkIndex,
  links,
  walkLinks,
} from "#components/usa-collection/collection.mjs";

/**
 * Scenario: Tab from the sentinel before the collection through every title
 * link, then once more.
 * Expected: each press reaches the next title link in document order, with
 * no stop on a picture, date, description or tag, and the last press leaves
 * for the sentinel after the collection.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the collection through every
 * title link, then once more.
 * Expected: each press reaches the previous title link in document order,
 * and the last press leaves for the sentinel before the collection.
 */
async function expectReverseTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { key: "Shift+Tab", leave: true });
}

/**
 * Scenario: Tab to each title link in turn and press Enter.
 * Expected: each Enter activates the focused link once, and focus stays on
 * it.
 */
async function expectEnterActivates(page, variant) {
  await walkLinks(page, variant, async (index) => {
    await page.keyboard.press("Enter");
    expect(
      await activations(page),
      `Enter must activate link ${index + 1} once`,
    ).toEqual(Array.from({ length: index + 1 }, (_, link) => link));
    expect(
      await focusedLinkIndex(page),
      `Focus must stay on link ${index + 1}`,
    ).toBe(index);
  });
}

/**
 * Scenario: Tab through every title link, observing the page context.
 * Expected: focus alone opens no window and changes neither the URL nor the
 * document.
 */
async function expectFocusKeepsContext(page, variant) {
  await expectNoContextChange(page, () => walkLinks(page, variant));
}

describe("default variant", () => {
  test("[CL-K01] Tab reaches every title link in order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectTabOrder(page, "default");
  });

  test("[CL-K02] Shift+Tab reaches every title link in reverse order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[CL-K03] Enter activates each focused title link once", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectEnterActivates(page, "default");
  });

  test("[CL-K04] Focusing each title link leaves the page context unchanged", async ({
    page,
    openCollection,
  }) => {
    await observeWindowRequests(page);
    await openCollection("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-K01] Tab reaches every title link in order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectTabOrder(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-K01] Tab reaches every title link in order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectTabOrder(page, "media");
  });

  test("[CL-K02] Shift+Tab reaches every title link in reverse order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectReverseTabOrder(page, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-K01] Tab reaches every title link in order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectTabOrder(page, "only-headers");
  });

  test("[CL-K02] Shift+Tab reaches every title link in reverse order and then leaves", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectReverseTabOrder(page, "only-headers");
  });

  test("[CL-K03] Enter activates each focused title link once", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectEnterActivates(page, "only-headers");
  });

  test("[CL-K04] Focusing each title link leaves the page context unchanged", async ({
    page,
    openCollection,
  }) => {
    await observeWindowRequests(page);
    await openCollection("only-headers");
    await expectFocusKeepsContext(page, "only-headers");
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
   * Scenario: take the second title link out of the Tab order, then run the
   * Tab order check.
   * Expected: the check rejects the second press, which skips that link.
   */
  test("[CL-K01] A title link out of the Tab order fails the Tab order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "default")).rejects.toThrow(
      /Tab 2 must reach link 2, "Women-owned small business dashboard"/,
    );
  });

  /**
   * Scenario: give the first picture tabindex="0", then run the Tab order
   * check.
   * Expected: the check rejects the first press, which stops on the
   * picture.
   */
  test("[CL-K01] A focusable picture fails the Tab order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await page
      .locator(".usa-collection__img")
      .first()
      .evaluate((image) => image.setAttribute("tabindex", "0"));
    await expect(expectTabOrder(page, "media")).rejects.toThrow(
      /Tab 1 must reach link 1, "Gears of Government President’s Award winners", not img/,
    );
  });

  /**
   * Scenario: make the fourth title link swallow Shift+Tab, then run the
   * reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[CL-K02] A title link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "only-headers")).rejects.toThrow(
      /Shift\+Tab 3 must reach link 3, "A news item that’s on our own site"/,
    );
  });

  /**
   * Scenario: make the third title link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[CL-K03] A title link that cancels Enter fails the Enter activation check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "default")).rejects.toThrow(
      "Enter must activate link 3 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * second title link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[CL-K04] A transient window opened on focus fails the context check", async ({
    page,
    openCollection,
  }) => {
    await observeWindowRequests(page);
    await openCollection("default");
    await openTransientWindowOn(page.locator(links).nth(1), "focus");
    await expect(expectFocusKeepsContext(page, "default")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
