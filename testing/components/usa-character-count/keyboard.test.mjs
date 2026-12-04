import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import { pauseClock } from "#support/isolation.mjs";
import {
  announcementPause,
  countState,
  input,
  settledStatus,
  tabToField,
  text,
  textarea,
  typeCount,
} from "#components/usa-character-count/count.mjs";

const forward = [input.id, textarea.id, "after-character-count"];
const backward = [textarea.id, input.id, "before-character-count"];

/**
 * Tab from the sentinel visits the input, the textarea and the next control;
 * Shift+Tab walks back out the same way.
 */
async function expectTabThroughBothFields(page) {
  await page.locator("#before-character-count").focus();
  await expectFocusSequence(page, "Tab", forward);
  await expectFocusSequence(page, "Shift+Tab", backward);
}

/**
 * Records form submissions, unloads and every focus change from now on, so a
 * test can prove an action changed none of them.
 */
async function watchContext(page) {
  await page.evaluate(() => {
    window.contextChanges = [];
    document.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        window.contextChanges.push(`submit ${event.target.className}`);
      },
      true,
    );
    document.addEventListener(
      "focusin",
      (event) => window.contextChanges.push(`focus ${event.target.id}`),
      true,
    );
    window.addEventListener("beforeunload", () =>
      window.contextChanges.push("navigation"),
    );
  });
}

/** Expects nothing logged since watchContext and `focused` still focused. */
async function expectNoLoggedChange(page, focused) {
  expect(await page.evaluate(() => window.contextChanges)).toEqual([]);
  await expectFocus(page, focused);
}

/**
 * On a paused clock (count.mjs), Tab moves focus from `from` to `field`, then
 * every pending USWDS timer runs before the check that nothing else changed.
 */
async function expectFocusChangesNothing(page, from, field) {
  await page.locator(`#${from}`).focus();
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await expectFocus(page, field.id);
    expect(await page.evaluate(() => window.contextChanges)).toEqual([
      `focus ${field.id}`,
    ]);
    await page.evaluate(() => {
      window.contextChanges = [];
    });
    await page.clock.runFor(announcementPause);
  });
  await expectNoLoggedChange(page, field.id);
}

/**
 * On a paused clock, typing three characters past the limit updates the status
 * and error state, and after every USWDS timer has run nothing else changed.
 */
async function expectTypingPastLimitChangesNothing(page, field) {
  await tabToField(page, field);
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.insertText(text(field.limit));
    await page.keyboard.type("xyz");
    await page.clock.runFor(announcementPause);
  });
  expect(await countState(page, field)).toMatchObject({
    visible: "3 characters over limit",
    screenReader: settledStatus(field, field.limit + 3),
  });
  expect(
    await page
      .locator(`#${field.id}`)
      .evaluate((element) => element.validity.valid),
  ).toBe(false);
  await expectNoLoggedChange(page, field.id);
}

/**
 * Typing and Backspace edit the value and the count, and deleting the extra
 * characters clears the over-limit state.
 */
async function expectTypeAndDelete(page, field) {
  await typeCount(page, field, field.limit + 1);
  const element = page.locator(`#${field.id}`);
  expect(await element.evaluate((node) => node.validity.valid)).toBe(false);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  expect(await element.inputValue()).toBe(text(field.limit - 1));
  expect((await countState(page, field)).visible).toBe("1 character left");
  await expect
    .poll(async () => (await countState(page, field)).screenReader, {
      timeout: announcementPause + 1000,
    })
    .toBe(settledStatus(field, field.limit - 1));
  await expect
    .poll(() => element.evaluate((node) => node.validity.valid))
    .toBe(true);
  expect(
    await element.evaluate((node) =>
      node.classList.contains("usa-input--error"),
    ),
  ).toBe(false);
}

describe("default variant", () => {
  test("[CC-K01] Tab and Shift+Tab move into and out of the input and the textarea in order", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTabThroughBothFields(page);
  });

  test("[CC-K02] Tab and Shift+Tab leave both fields while they are over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, input.limit + 1);
    await typeCount(page, textarea, textarea.limit + 1);
    await expectTabThroughBothFields(page);
  });

  test("[CC-K03] Typing and Backspace in the input change its value and count and clear the over-limit state", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTypeAndDelete(page, input);
  });

  test("[CC-K03] Typing and Backspace in the textarea change its value and count and clear the over-limit state", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectTypeAndDelete(page, textarea);
  });

  test("[CC-K06] Focusing the input with Tab does not submit, navigate or move focus", async ({
    page,
    openCharacterCount,
  }) => {
    await pauseClock(page);
    await observeWindowRequests(page);
    await openCharacterCount();
    await expectFocusChangesNothing(page, "before-character-count", input);
  });

  test("[CC-K06] Focusing the textarea with Tab does not submit, navigate or move focus", async ({
    page,
    openCharacterCount,
  }) => {
    await pauseClock(page);
    await observeWindowRequests(page);
    await openCharacterCount();
    await expectFocusChangesNothing(page, input.id, textarea);
  });

  test("[CC-K07] Typing past the input's limit does not submit, navigate or move focus", async ({
    page,
    openCharacterCount,
  }) => {
    await pauseClock(page);
    await observeWindowRequests(page);
    await openCharacterCount();
    await expectTypingPastLimitChangesNothing(page, input);
  });

  test("[CC-K07] Typing past the textarea's limit does not submit, navigate or move focus", async ({
    page,
    openCharacterCount,
  }) => {
    await pauseClock(page);
    await observeWindowRequests(page);
    await openCharacterCount();
    await expectTypingPastLimitChangesNothing(page, textarea);
  });
});

describe("disabled variant", () => {
  test("[CC-K04] Tab and Shift+Tab skip both disabled fields", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("disabled");
    await page.locator("#before-character-count").focus();
    await expectFocusSequence(page, "Tab", ["after-character-count"]);
    await expectFocusSequence(page, "Shift+Tab", ["before-character-count"]);
  });
});

describe("aria-disabled variant", () => {
  test("[CC-K05] Tab and Shift+Tab still reach both aria-disabled fields in order", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("aria-disabled");
    await expectTabThroughBothFields(page);
  });
});
