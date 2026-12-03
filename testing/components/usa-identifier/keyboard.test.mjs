import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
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
} from "#components/usa-identifier/identifier.mjs";

/**
 * Scenario: Tab from the sentinel before the identifier through every link,
 * then once more.
 * Expected: each press reaches the next link in document order, logos
 * first, then the disclaimer, required and USA.gov links, and the last press
 * leaves for the sentinel after the identifier.
 */
async function expectTabOrder(page, variant) {
  await walkLinks(page, variant, undefined, { leave: true });
}

/**
 * Scenario: Shift+Tab from the sentinel after the identifier through every
 * link, then once more.
 * Expected: each press reaches the previous link in document order, and the
 * last press leaves for the sentinel before the identifier.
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
  test("[ID-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectTabOrder(page, "default");
  });

  test("[ID-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[ID-K03] Enter activates each focused link once", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectEnterActivates(page, "default");
  });

  test("[ID-K04] Focusing each link leaves the page context unchanged", async ({
    page,
    openIdentifier,
  }) => {
    await observeWindowRequests(page);
    await openIdentifier("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("default-spanish variant", () => {
  test("[ID-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectTabOrder(page, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  test("[ID-K01] Tab reaches both logos and every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectTabOrder(page, "multiple-logos");
  });

  test("[ID-K02] Shift+Tab reaches every link and both logos in reverse order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectReverseTabOrder(page, "multiple-logos");
  });

  test("[ID-K03] Enter activates each focused logo and link once", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectEnterActivates(page, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-K01] Tab reaches both logos and every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectTabOrder(page, "multiple-logos-spanish");
  });

  test("[ID-K04] Focusing each logo and link leaves the page context unchanged", async ({
    page,
    openIdentifier,
  }) => {
    await observeWindowRequests(page);
    await openIdentifier("multiple-logos-spanish");
    await expectFocusKeepsContext(page, "multiple-logos-spanish");
  });
});

describe("no-logos variant", () => {
  test("[ID-K01] Tab starts at the disclaimer link, reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectTabOrder(page, "no-logos");
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-K01] Tab starts at the disclaimer link, reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectTabOrder(page, "no-logos-spanish");
  });

  test("[ID-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectReverseTabOrder(page, "no-logos-spanish");
  });

  test("[ID-K03] Enter activates each focused link once", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectEnterActivates(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectTabOrder(page, "taxpayer-disclaimer");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-K01] Tab reaches every link in order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectTabOrder(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-K02] Shift+Tab reaches every link in reverse order and then leaves", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectReverseTabOrder(page, "taxpayer-disclaimer-spanish");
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
   * Scenario: take the second logo out of the Tab order, then run the Tab
   * order check.
   * Expected: the check rejects the second press, which skips that logo.
   */
  test("[ID-K01] A logo out of the Tab order fails the Tab order check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "multiple-logos")).rejects.toThrow(
      /Tab 2 must reach link 2, "<Other agency> logo"/,
    );
  });

  /**
   * Scenario: make the fourth required link swallow Shift+Tab, then run the
   * reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[ID-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(links)
      .nth(5)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "default")).rejects.toThrow(
      /Shift\+Tab 6 must reach link 5, "FOIA requests"/,
    );
  });

  /**
   * Scenario: make the USA.gov link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[ID-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(links)
      .last()
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "default")).rejects.toThrow(
      "Enter must activate link 10 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * disclaimer's agency link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[ID-K04] A transient window opened on focus fails the context check", async ({
    page,
    openIdentifier,
  }) => {
    await observeWindowRequests(page);
    await openIdentifier("default");
    await openTransientWindowOn(page.locator(links).nth(1), "focus");
    await expect(expectFocusKeepsContext(page, "default")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
