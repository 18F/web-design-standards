import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";
import { pauseClock } from "#support/isolation.mjs";

/**
 * The shipped examples: a 25-character text input and a 50-character textarea,
 * each with a visible hint and a screen-reader-only limit message.
 */
export const input = {
  id: "with-hint-input",
  label: "Text input",
  limit: 25,
  limitMessage: "You can enter up to 25 characters",
  hint: "This is an input with a character counter.",
};
export const textarea = {
  id: "with-hint-textarea",
  label: "Textarea",
  limit: 50,
  limitMessage: "You can enter up to 50 characters",
  hint: "This is a textarea with a character counter.",
};

/**
 * packages/usa-character-count/src/index.js: the screen-reader status waits for
 * a 1200 ms pause in typing, and recovery below the limit and the initial
 * aria-live attribute each wait 100 ms.
 */
export const announcementPause = 1200;
export const recoveryDelay = 100;

/**
 * `length` characters of plain text, so tests can type or paste exact counts.
 */
export const text = (length) =>
  "abcdefghijklmnopqrstuvwxyz".repeat(3).slice(0, length);

/**
 * The field's visible count, its screen-reader status and that status's
 * politeness, read from the elements USWDS JS added to the component.
 */
export const countState = (page, field) =>
  page.locator(`#${field.id}`).evaluate((element) => {
    const root = element.closest(".usa-character-count");
    const visible = root.querySelector(".usa-character-count__status");
    const status = root.querySelector(".usa-character-count__sr-status");
    return {
      value: element.value.length,
      visible: visible.textContent,
      screenReader: status.textContent,
      live: status.getAttribute("aria-live"),
    };
  });

/**
 * Tabs from the sentinel until `field` has focus. Every earlier field must be a
 * tab stop.
 */
export const tabToField = (page, field) =>
  tabTo(page, `#${field.id}`, { from: "#before-character-count", limit: 3 });

/** The screen-reader status USWDS settles on for `length` characters. */
export function settledStatus(field, length) {
  if (length === 0) return `${field.limit} characters allowed`;
  const difference = Math.abs(field.limit - length);
  const count = `${difference} character${difference === 1 ? "" : "s"}`;
  return length > field.limit
    ? `Character limit exceeded. ${count} over limit`
    : `${count} left`;
}

/**
 * Tabs to `field`, selects any existing text, types `length` characters over it
 * on the real clock and waits for the screen-reader status to settle, so the
 * field is in its final under- or over-limit state.
 */
export async function typeCount(page, field, length) {
  await tabToField(page, field);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text(length));
  expect((await countState(page, field)).value).toBe(length);
  await expect
    .poll(async () => (await countState(page, field)).screenReader, {
      timeout: announcementPause + 2000,
    })
    .toBe(settledStatus(field, length));
}

/**
 * USWDS adds aria-live to both status regions 100 ms after init. Waiting for it
 * keeps a state captured right after load from changing on its own.
 */
export async function waitForLiveRegions(page) {
  for (const field of [input, textarea])
    await expect
      .poll(async () => (await countState(page, field)).live)
      .toBe("polite");
}

/**
 * Every status and error test runs on a paused page clock, so each USWDS timer
 * fires only when the test advances time: no sleeps, and a timer that fires one
 * millisecond early or late fails.
 */
export async function openPaused(page, openCharacterCount) {
  await pauseClock(page);
  await openCharacterCount();
}

/**
 * The screen-reader status starts without aria-live, so its initial text is not
 * announced on load, and becomes polite 100 ms later. Then focus moves to
 * `field`.
 */
export async function startTyping(page, field) {
  const limit = `${field.limit} characters allowed`;
  expect(await countState(page, field)).toMatchObject({
    visible: limit,
    screenReader: limit,
    live: null,
  });
  await page.clock.runFor(recoveryDelay);
  expect((await countState(page, field)).live).toBe("polite");
  await tabToField(page, field);
}

/**
 * Inserts `length` characters as one trusted edit on the paused clock, then
 * lets the status settle, so a test starts from a known count.
 */
export async function fillTo(page, field, length) {
  await page.keyboard.insertText(text(length));
  await page.clock.runFor(announcementPause);
  expect((await countState(page, field)).value).toBe(length);
}

/** Both fields hold three characters under their limits. */
export async function typeUnderLimit(page) {
  await typeCount(page, input, 3);
  await typeCount(page, textarea, 3);
}

/** Both fields hold two characters over their limits. */
export async function typeOverLimit(page) {
  await typeCount(page, input, input.limit + 2);
  await typeCount(page, textarea, textarea.limit + 2);
}
