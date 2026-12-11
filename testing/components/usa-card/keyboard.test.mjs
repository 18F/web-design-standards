import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
} from "#support/context.mjs";
import {
  expectKeyLeavesToSentinel,
  expectShiftTabThroughControls,
} from "#support/focus.mjs";
import {
  focusedCardIndex,
  layouts,
  links,
  walkCards,
} from "#components/usa-card/cards.mjs";

const clicks = recordsOf("cardClicks");

/**
 * Scenario: Tab from the sentinel before the cards through every card, then
 * once more.
 * Expected: each press reaches the link in the next card, the only stop in
 * each card, and the last press leaves for the sentinel after the cards.
 */
async function expectTabOrder(page, variant) {
  await walkCards(page, variant);
  await expectKeyLeavesToSentinel(page, "Tab", {
    name: "card",
    noun: "card link",
  });
}

/**
 * Scenario: Shift+Tab from the sentinel after the cards through every card,
 * then once more.
 * Expected: each press reaches the link in the previous card, and the last
 * press leaves for the sentinel before the cards.
 */
async function expectReverseTabOrder(page, variant) {
  const layout = layouts[variant];
  await expectShiftTabThroughControls(page, {
    name: "card",
    count: layout.length,
    focused: focusedCardIndex,
    expected: (index) => index,
    describe: (index) =>
      `the link in card ${index + 1}, "${layout[index].title}"`,
    noun: "card link",
  });
}

/**
 * Scenario: Tab to each card link in turn and press Enter.
 * Expected: each Enter activates the focused link once, and focus stays on
 * it.
 */
async function expectEnterActivates(page, variant) {
  await walkCards(page, variant, async (index) => {
    await page.keyboard.press("Enter");
    expect(
      await clicks(page),
      `Enter must activate the link in card ${index + 1} once`,
    ).toEqual(Array.from({ length: index + 1 }, (_, link) => link));
    expect(
      await focusedCardIndex(page),
      `Focus must stay on the link in card ${index + 1}`,
    ).toBe(index);
  });
}

/**
 * Scenario: Tab through every card link, observing the page context.
 * Expected: focus alone opens no window and changes neither the URL nor the
 * document.
 */
async function expectFocusKeepsContext(page, variant) {
  await expectNoContextChange(page, () => walkCards(page, variant));
}

describe("default variant", () => {
  test("[CD-K01] Tab reaches the link in every card in order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectTabOrder(page, "default");
  });

  test("[CD-K02] Shift+Tab reaches the link in every card in reverse order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectReverseTabOrder(page, "default");
  });

  test("[CD-K03] Enter activates each focused card link once", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectEnterActivates(page, "default");
  });

  test("[CD-K04] Focusing each card link leaves the page context unchanged", async ({
    page,
    openCard,
  }) => {
    await observeWindowRequests(page);
    await openCard("default");
    await expectFocusKeepsContext(page, "default");
  });
});

describe("flag variant", () => {
  test("[CD-K01] Tab reaches the link in every card in order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectTabOrder(page, "flag");
  });

  test("[CD-K02] Shift+Tab reaches the link in every card in reverse order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectReverseTabOrder(page, "flag");
  });

  test("[CD-K03] Enter activates each focused card link once", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectEnterActivates(page, "flag");
  });

  test("[CD-K04] Focusing each card link leaves the page context unchanged", async ({
    page,
    openCard,
  }) => {
    await observeWindowRequests(page);
    await openCard("flag");
    await expectFocusKeepsContext(page, "flag");
  });
});

describe("media variant", () => {
  test("[CD-K01] Tab reaches the link in every card in order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectTabOrder(page, "media");
  });

  test("[CD-K02] Shift+Tab reaches the link in every card in reverse order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectReverseTabOrder(page, "media");
  });

  test("[CD-K03] Enter activates each focused card link once", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectEnterActivates(page, "media");
  });

  test("[CD-K04] Focusing each card link leaves the page context unchanged", async ({
    page,
    openCard,
  }) => {
    await observeWindowRequests(page);
    await openCard("media");
    await expectFocusKeepsContext(page, "media");
  });
});

describe("test variant", () => {
  test("[CD-K01] Tab reaches the link in every card in order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectTabOrder(page, "test");
  });

  test("[CD-K02] Shift+Tab reaches the link in every card in reverse order and then leaves", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectReverseTabOrder(page, "test");
  });

  test("[CD-K03] Enter activates each focused card link once", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectEnterActivates(page, "test");
  });

  test("[CD-K04] Focusing each card link leaves the page context unchanged", async ({
    page,
    openCard,
  }) => {
    await observeWindowRequests(page);
    await openCard("test");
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
   * Scenario: take the third card's link out of the Tab order, then run the
   * Tab order check.
   * Expected: the check rejects the third press, which skips that card.
   */
  test("[CD-K01] A card link out of the Tab order fails the Tab order check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("tabindex", "-1"));
    await expect(expectTabOrder(page, "default")).rejects.toThrow(
      'Tab 3 must reach the link in card 3, "Media with header first"',
    );
  });

  /**
   * Scenario: make the second card's heading focusable, a second stop in
   * that card, then run the Tab order check.
   * Expected: the check rejects the second press, which reaches the heading.
   */
  test("[CD-K01] A focusable card heading fails the Tab order check", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await page
      .locator(".usa-card__heading")
      .nth(1)
      .evaluate((heading) => heading.setAttribute("tabindex", "0"));
    await expect(expectTabOrder(page, "flag")).rejects.toThrow(
      "Tab 2 must reach a card link",
    );
  });

  /**
   * Scenario: make the third card's link swallow Shift+Tab, then run the
   * reverse order check.
   * Expected: the check rejects the press that stays on that link.
   */
  test("[CD-K02] A link that swallows Shift+Tab fails the reverse order check", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Tab" && event.shiftKey) event.preventDefault();
        }),
      );
    await expect(expectReverseTabOrder(page, "media")).rejects.toThrow(
      'Shift+Tab 3 must reach the link in card 2, "Inset media"',
    );
  });

  /**
   * Scenario: make the fourth card's link cancel Enter, then run the Enter
   * activation check.
   * Expected: the check rejects that link, which Enter no longer activates.
   */
  test("[CD-K03] A link that cancels Enter fails the Enter activation check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) =>
        link.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.preventDefault();
        }),
      );
    await expect(expectEnterActivates(page, "default")).rejects.toThrow(
      "Enter must activate the link in card 4 once",
    );
  });

  /**
   * Scenario: a script opens and immediately closes a window when the
   * second card's link receives focus, then run the context check.
   * Expected: the check rejects the window request.
   */
  test("[CD-K04] A transient window opened on focus fails the context check", async ({
    page,
    openCard,
  }) => {
    await observeWindowRequests(page);
    await openCard("flag");
    await openTransientWindowOn(page.locator(links).nth(1), "focus");
    await expect(expectFocusKeepsContext(page, "flag")).rejects.toThrow(
      /expected 1 to be \+0/,
    );
  });
});
