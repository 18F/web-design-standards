import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import {
  chosen,
  recordChanges,
  recordedChanges,
  selectId,
  selectLocator,
  selectState,
  tabToSelect,
} from "#components/usa-select/select.mjs";

/**
 * Tab from the sentinel reaches the select and then the next control;
 * Shift+Tab walks back out the same way.
 */
async function expectTabThroughSelect(page) {
  await page.locator("#before-select").focus();
  await expectFocusSequence(page, "Tab", [selectId, "after-select"]);
  await expectFocusSequence(page, "Shift+Tab", [selectId, "before-select"]);
}

/** Whether the select's options popup is showing. */
const isOpen = (page) =>
  selectLocator(page).evaluate((select) => select.matches(":open"));

/**
 * Presses each key in `presses` on the focused select and expects the option
 * index chosen after it, with one change event per press, the options closed
 * and focus kept.
 */
async function expectKeyChoices(page, presses) {
  await tabToSelect(page);
  await recordChanges(page);
  for (const [key, index] of presses) {
    await page.keyboard.press(key);
    expect(await selectState(page), `State after ${key}`).toEqual(
      await chosen(page, index),
    );
    expect(await isOpen(page), `Options open after ${key}`).toBe(false);
  }
  expect(await recordedChanges(page)).toEqual(
    presses.map(([, index]) => [index]),
  );
  await expectFocus(page, selectId);
}

/**
 * Presses each key in `presses` on the focused list and expects the option
 * indexes selected after it, then Tab leaves the list with them selected.
 */
async function expectListChoices(page, presses) {
  await tabToSelect(page);
  for (const [key, selected] of presses) {
    await page.keyboard.press(key);
    expect((await selectState(page)).selected, `After ${key}`).toEqual(
      selected,
    );
  }
  await page.keyboard.press("Tab");
  await expectFocus(page, "after-select");
  expect((await selectState(page)).selected).toEqual(presses.at(-1)[1]);
}

describe("default variant", () => {
  test("[SL-K01] Tab and Shift+Tab move into and out of the select", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectTabThroughSelect(page);
  });

  /**
   * Keys: "o" chooses Option A in place. Arrow keys, Space and Escape on the
   * closed select follow the platform key map, which USWDS does not change;
   * see "Native key map" in the README.
   */
  test("[SL-K02] Typing a letter chooses the first option starting with it and leaves the page context unchanged", async ({
    page,
    openSelect,
  }) => {
    await observeWindowRequests(page);
    await openSelect();
    await expectNoContextChange(page, () => expectKeyChoices(page, [["o", 1]]));
  });

  /**
   * expectNoContextChange checks the URL, document focus and window requests.
   * Its document.hasFocus() check cannot fail under Playwright, which
   * emulates focus per page; the native reader lanes observe real document
   * focus.
   */
  describe("browsing context", () => {
    test("[SL-K06] Focus leaves the page context unchanged", async ({
      page,
      openSelect,
    }) => {
      await observeWindowRequests(page);
      await openSelect();
      await expectNoContextChange(page, () => tabToSelect(page));
      expect(await selectState(page)).toEqual(await chosen(page, 0));
    });

    /**
     * Scenario: a script opens and immediately closes a window when the
     * select receives focus; Tab to it.
     * Expected: the window observer counts one request.
     */
    test(
      "[SL-K06] A transient window opened on focus fails the context check",
      { tags: ["control"] },
      async ({ page, openSelect }) => {
        await observeWindowRequests(page);
        await openSelect();
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(selectLocator(page), "focus");
        await tabToSelect(page);
        expect(await windowRequests(page)).toBe(1);
      },
    );

    /**
     * Scenario: a script opens and immediately closes a window when the
     * choice changes; Tab to the select and type "o".
     * Expected: the window observer counts one request.
     */
    test(
      "[SL-K02] A transient window opened on change fails the context check",
      { tags: ["control"] },
      async ({ page, openSelect }) => {
        await observeWindowRequests(page);
        await openSelect();
        await openTransientWindowOn(selectLocator(page), "change");
        await tabToSelect(page);
        await page.keyboard.press("o");
        expect(await windowRequests(page)).toBe(1);
      },
    );
  });
});

describe("multiple variant", () => {
  test("[SL-K01] Tab and Shift+Tab move into and out of the select", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectTabThroughSelect(page);
  });

  test("[SL-K05] Arrow keys choose one option and Shift with an arrow adds the next", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectListChoices(page, [
      ["ArrowDown", [0]],
      ["ArrowDown", [1]],
      ["Shift+ArrowDown", [1, 2]],
      ["Shift+ArrowDown", [1, 2, 3]],
    ]);
  });
});

describe("disabled variant", () => {
  test("[SL-K03] Tab and Shift+Tab skip the disabled select", async ({
    page,
    openSelect,
  }) => {
    await openSelect("disabled");
    await page.locator("#before-select").focus();
    await expectFocusSequence(page, "Tab", ["after-select"]);
    await expectFocusSequence(page, "Shift+Tab", ["before-select"]);
  });
});

describe("aria-disabled variant", () => {
  test("[SL-K04] Tab and Shift+Tab still reach the aria-disabled select", async ({
    page,
    openSelect,
  }) => {
    await openSelect("aria-disabled");
    await expectTabThroughSelect(page);
  });
});
