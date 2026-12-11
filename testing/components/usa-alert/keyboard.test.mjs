import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  alertLinks,
  alerts,
  clicks,
  exampleLinks,
  focusedLinkIndex,
  storyLink,
  walkLinks,
} from "#components/usa-alert/alerts.mjs";

/**
 * Scenario: Tab from the sentinel before the example through every link,
 * then once more.
 * Expected: each press reaches the next link in document order, the link in
 * the alert's text included, and the last press leaves for the sentinel
 * after the example.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the example through every
 * link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the example.
 */
async function expectReverseTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { key: "Shift+Tab", leave: true });
}

/**
 * Scenario: Tab to the link in the alert's text, the last link of the
 * example, and press Enter. Links outside the alert are passed over, since
 * the Test page's issue link leads off the page.
 * Expected: Enter activates the alert's link once, and focus stays on it.
 */
async function expectEnterActivates(page, variant) {
  const last = alerts[variant].links.length - 1;
  await walkLinks(page, variant, async (index) => {
    if (index !== last) return;
    await page.keyboard.press("Enter");
    expect(
      await clicks(page),
      "Enter must activate the alert's link once",
    ).toEqual([storyLink]);
    expect(
      await focusedLinkIndex(page),
      "Focus must stay on the alert's link",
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
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectTabOrder(page, "default");
  });

  test("[AL-K02] Shift+Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[AL-K03] Enter activates the focused alert link once", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectEnterActivates(page, "default");
  });
});

describe("emergency variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectTabOrder(page, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectTabOrder(page, "error");
  });

  test("[AL-K02] Shift+Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectReverseTabOrder(page, "error");
  });

  test("[AL-K03] Enter activates the focused alert link once", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectEnterActivates(page, "error");
  });

  test("[AL-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openAlert,
  }) => {
    await observeWindowRequests(page);
    await openAlert("error");
    await expectFocusKeepsContext(page, "error");
  });
});

describe("info variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectTabOrder(page, "info");
  });
});

describe("no-header variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectTabOrder(page, "no-header");
  });
});

describe("no-icon variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectTabOrder(page, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectTabOrder(page, "slim");
  });
});

describe("success variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectTabOrder(page, "success");
  });
});

describe("warning variant", () => {
  test("[AL-K01] Tab reaches the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectTabOrder(page, "warning");
  });
});

describe("test variant", () => {
  test("[AL-K01] Tab reaches the issue link, then the alert's link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectTabOrder(page, "test");
  });

  test("[AL-K02] Shift+Tab reaches the alert's link, then the issue link and then leaves", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectReverseTabOrder(page, "test");
  });

  test("[AL-K03] Enter activates the focused alert link once", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectEnterActivates(page, "test");
  });

  test("[AL-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openAlert,
  }) => {
    await observeWindowRequests(page);
    await openAlert("test");
    await expectFocusKeepsContext(page, "test");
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
   * Scenario: on the Test page, take the alert's link out of the Tab order,
   * then run the Tab order check.
   * Expected: the check rejects the second press, which skips that link.
   */
  test("[AL-K01] An alert link out of the Tab order fails the Tab order check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page
      .locator(alertLinks)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "test")).rejects.toThrow(
      `Tab 2 must reach link 2, "${storyLink}"`,
    );
  });

  /**
   * Scenario: on the Test page, make the alert's link swallow Shift+Tab, then
   * run the reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[AL-K02] An alert link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page.locator(alertLinks).evaluate((link) =>
      link.addEventListener("keydown", (event) => {
        if (event.key === "Tab" && event.shiftKey) event.preventDefault();
      }),
    );
    await expect(expectReverseTabOrder(page, "test")).rejects.toThrow(
      'Shift+Tab 2 must reach link 1, "#3569"',
    );
  });

  /**
   * Scenario: make the error alert's link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects the link, which Enter no longer activates.
   */
  test("[AL-K03] An alert link that cancels Enter fails the Enter activation check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.locator(alertLinks).evaluate((link) =>
      link.addEventListener("keydown", (event) => {
        if (event.key === "Enter") event.preventDefault();
      }),
    );
    await expect(expectEnterActivates(page, "error")).rejects.toThrow(
      "Enter must activate the alert's link once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the error
   * alert's link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[AL-K04] A transient window opened on focus fails the context check", async ({
    page,
    openAlert,
  }) => {
    await observeWindowRequests(page);
    await openAlert("error");
    await openTransientWindowOn(page.locator(exampleLinks).last(), "focus");
    await expect(expectFocusKeepsContext(page, "error")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
