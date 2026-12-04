import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  announcementPause,
  countState,
  fillTo,
  input,
  openPaused,
  recoveryDelay,
  startTyping,
  tabToField,
  text,
  textarea,
} from "#components/usa-character-count/count.mjs";

/**
 * Advances the clock to one millisecond before the announcement pause ends,
 * expects the screen-reader status to still read `before`, then advances the
 * last millisecond and expects `after` with the given politeness. Focus stays
 * in the field throughout.
 */
async function expectAnnouncedAfterPause(page, field, before, after, live) {
  await page.clock.runFor(announcementPause - 1);
  expect((await countState(page, field)).screenReader).toBe(before);
  await page.clock.runFor(1);
  expect(await countState(page, field)).toMatchObject({
    screenReader: after,
    live,
  });
  await expectFocus(page, field.id);
}

async function expectTypingAnnouncedAfterPause(
  page,
  openCharacterCount,
  field,
) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await page.keyboard.type("abc");
  const left = `${field.limit - 3} characters left`;
  expect(await countState(page, field)).toMatchObject({
    value: 3,
    visible: left,
    screenReader: `${field.limit} characters allowed`,
  });
  await expectAnnouncedAfterPause(
    page,
    field,
    `${field.limit} characters allowed`,
    left,
    "polite",
  );
}

async function expectTypingRestartsPause(page, openCharacterCount, field) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await page.keyboard.type("a");
  await page.clock.runFor(announcementPause - 1);
  await page.keyboard.type("b");
  expect((await countState(page, field)).visible).toBe(
    `${field.limit - 2} characters left`,
  );
  await expectAnnouncedAfterPause(
    page,
    field,
    `${field.limit} characters allowed`,
    `${field.limit - 2} characters left`,
    "polite",
  );
}

/**
 * At the limit the status reads 0 left. One more character announces the
 * exceeded message assertively after the pause, then a second one updates the
 * count without dropping back to polite.
 */
async function expectOverLimitAnnouncedAssertively(
  page,
  openCharacterCount,
  field,
) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await fillTo(page, field, field.limit - 1);
  await page.keyboard.type("x");
  await expectAnnouncedAfterPause(
    page,
    field,
    "1 character left",
    "0 characters left",
    "polite",
  );
  await page.keyboard.type("y");
  expect((await countState(page, field)).visible).toBe(
    "1 character over limit",
  );
  await expectAnnouncedAfterPause(
    page,
    field,
    "0 characters left",
    "Character limit exceeded. 1 character over limit",
    "assertive",
  );
  await page.keyboard.type("z");
  await expectAnnouncedAfterPause(
    page,
    field,
    "Character limit exceeded. 1 character over limit",
    "Character limit exceeded. 2 characters over limit",
    "assertive",
  );
}

/**
 * Crossing back under the limit cancels the pending exceeded message and
 * announces the count politely after the short recovery delay.
 */
async function expectRecoveryAnnouncedQuickly(page, openCharacterCount, field) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await fillTo(page, field, field.limit + 1);
  const exceeded = "Character limit exceeded. 1 character over limit";
  expect(await countState(page, field)).toMatchObject({
    screenReader: exceeded,
    live: "assertive",
  });
  await page.keyboard.type("x");
  await page.clock.runFor(announcementPause - 1);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  expect((await countState(page, field)).visible).toBe("0 characters left");
  await page.clock.runFor(recoveryDelay - 1);
  expect((await countState(page, field)).screenReader).toBe(exceeded);
  await page.clock.runFor(1);
  expect(await countState(page, field)).toMatchObject({
    screenReader: "0 characters left",
    live: "polite",
  });
  // The cancelled exceeded message never arrives late.
  await page.clock.runFor(announcementPause);
  expect((await countState(page, field)).screenReader).toBe(
    "0 characters left",
  );
  await expectFocus(page, field.id);
}

/**
 * Copies eleven characters from the other field and pastes them twice with the
 * keyboard; the browser reports each as a trusted paste.
 */
async function expectPasteAnnouncedAfterPause(
  page,
  openCharacterCount,
  field,
  source,
) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, source);
  await page.keyboard.insertText("hello world");
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("ControlOrMeta+C");
  await page.clock.runFor(announcementPause);
  await tabToField(page, field);
  await page.locator(`#${field.id}`).evaluate((element) => {
    window.pastes = [];
    element.addEventListener("input", (event) =>
      window.pastes.push([event.inputType, event.isTrusted]),
    );
  });
  await page.keyboard.press("ControlOrMeta+V");
  await page.keyboard.press("ControlOrMeta+V");
  expect(await page.evaluate(() => window.pastes)).toEqual([
    ["insertFromPaste", true],
    ["insertFromPaste", true],
  ]);
  const left = `${field.limit - 22} characters left`;
  expect(await countState(page, field)).toMatchObject({
    value: 22,
    visible: left,
  });
  await expectAnnouncedAfterPause(
    page,
    field,
    `${field.limit} characters allowed`,
    left,
    "polite",
  );
}

async function expectClearingAnnouncesAllowance(
  page,
  openCharacterCount,
  field,
) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await fillTo(page, field, 5);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  const allowance = `${field.limit} characters allowed`;
  expect(await countState(page, field)).toMatchObject({
    value: 0,
    visible: allowance,
  });
  await expectAnnouncedAfterPause(
    page,
    field,
    `${field.limit - 5} characters left`,
    allowance,
    "polite",
  );
}

/**
 * USWDS moves maxlength to data-maxlength, so the browser accepts characters
 * past the limit and the status reports them instead of silently dropping them.
 */
async function expectTypingPastLimitKept(page, openCharacterCount, field) {
  await openPaused(page, openCharacterCount);
  const element = page.locator(`#${field.id}`);
  expect(await element.getAttribute("maxlength")).toBeNull();
  expect(
    await element.evaluate((node) =>
      node.closest(".usa-character-count").getAttribute("data-maxlength"),
    ),
  ).toBe(String(field.limit));
  await startTyping(page, field);
  await fillTo(page, field, field.limit);
  await page.keyboard.type("xyz");
  expect(await element.inputValue()).toBe(`${text(field.limit)}xyz`);
  expect((await countState(page, field)).visible).toBe(
    "3 characters over limit",
  );
}

describe("text input", () => {
  test("[CC-L01] Typing updates the count at once and the polite status after 1200 ms, keeping focus", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingAnnouncedAfterPause(page, openCharacterCount, input);
  });

  test("[CC-L02] Typing again before the pause ends restarts the wait for the screen reader status", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingRestartsPause(page, openCharacterCount, input);
  });

  test("[CC-L03] Typing past the limit announces the exceeded message assertively after the pause, keeping focus", async ({
    page,
    openCharacterCount,
  }) => {
    await expectOverLimitAnnouncedAssertively(page, openCharacterCount, input);
  });

  test("[CC-L04] Deleting under the limit announces the count politely after 100 ms and drops the exceeded message", async ({
    page,
    openCharacterCount,
  }) => {
    await expectRecoveryAnnouncedQuickly(page, openCharacterCount, input);
  });

  test("[CC-L05] A keyboard paste updates the count at once and the status after the pause", async ({
    page,
    openCharacterCount,
  }) => {
    await expectPasteAnnouncedAfterPause(
      page,
      openCharacterCount,
      input,
      textarea,
    );
  });

  test("[CC-L06] Clearing the field announces the full character allowance again", async ({
    page,
    openCharacterCount,
  }) => {
    await expectClearingAnnouncesAllowance(page, openCharacterCount, input);
  });

  test("[CC-L07] The browser keeps characters typed past the limit and the status counts them", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingPastLimitKept(page, openCharacterCount, input);
  });
});

describe("textarea", () => {
  test("[CC-L01] Typing updates the count at once and the polite status after 1200 ms, keeping focus", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingAnnouncedAfterPause(page, openCharacterCount, textarea);
  });

  test("[CC-L02] Typing again before the pause ends restarts the wait for the screen reader status", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingRestartsPause(page, openCharacterCount, textarea);
  });

  test("[CC-L03] Typing past the limit announces the exceeded message assertively after the pause, keeping focus", async ({
    page,
    openCharacterCount,
  }) => {
    await expectOverLimitAnnouncedAssertively(
      page,
      openCharacterCount,
      textarea,
    );
  });

  test("[CC-L04] Deleting under the limit announces the count politely after 100 ms and drops the exceeded message", async ({
    page,
    openCharacterCount,
  }) => {
    await expectRecoveryAnnouncedQuickly(page, openCharacterCount, textarea);
  });

  test("[CC-L05] A keyboard paste updates the count at once and the status after the pause", async ({
    page,
    openCharacterCount,
  }) => {
    await expectPasteAnnouncedAfterPause(
      page,
      openCharacterCount,
      textarea,
      input,
    );
  });

  test("[CC-L06] Clearing the field announces the full character allowance again", async ({
    page,
    openCharacterCount,
  }) => {
    await expectClearingAnnouncesAllowance(page, openCharacterCount, textarea);
  });

  test("[CC-L07] The browser keeps characters typed past the limit and the status counts them", async ({
    page,
    openCharacterCount,
  }) => {
    await expectTypingPastLimitKept(page, openCharacterCount, textarea);
  });
});
