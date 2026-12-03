import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  countState,
  fillTo,
  input,
  openPaused,
  recoveryDelay,
  startTyping,
  text,
  textarea,
  typeCount,
} from "#components/usa-character-count/count.mjs";

/**
 * Class names and validity USWDS sets on the field, its label, form group and
 * visible status.
 */
const errorState = (page, field) =>
  page.locator(`#${field.id}`).evaluate((element) => {
    const root = element.closest(".usa-character-count");
    return {
      valid: element.validity.valid,
      message: element.validationMessage,
      field: element.classList.contains("usa-input--error"),
      label: document
        .querySelector(`label[for="${element.id}"]`)
        .classList.contains("usa-label--error"),
      group: root
        .querySelector(".usa-form-group")
        .classList.contains("usa-form-group--error"),
      status: root
        .querySelector(".usa-character-count__status")
        .classList.contains("usa-character-count__status--invalid"),
    };
  });

const errorsOn = {
  valid: false,
  message: "The content is too long.",
  field: true,
  label: true,
  group: true,
  status: true,
};
const errorsOff = {
  valid: true,
  message: "",
  field: false,
  label: false,
  group: false,
  status: false,
};

/**
 * The first character past the limit marks the field invalid at once, and the
 * visible status says how many characters to remove.
 */
async function expectOverLimitIdentified(page, openCharacterCount, field) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await fillTo(page, field, field.limit);
  expect(await errorState(page, field)).toEqual(errorsOff);
  await page.keyboard.type("xy");
  expect(await errorState(page, field)).toEqual(errorsOn);
  expect((await countState(page, field)).visible).toBe(
    "2 characters over limit",
  );
  expect(
    await page
      .locator(`#${field.id}`)
      .evaluate((element) => element.form.checkValidity()),
  ).toBe(false);
}

/**
 * Deleting the extra characters removes the error styles at once and clears the
 * validation message 100 ms later.
 */
async function expectFixClearsError(page, openCharacterCount, field) {
  await openPaused(page, openCharacterCount);
  await startTyping(page, field);
  await fillTo(page, field, field.limit + 2);
  expect(await errorState(page, field)).toEqual(errorsOn);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  expect(await errorState(page, field)).toEqual({
    ...errorsOff,
    valid: false,
    message: "The content is too long.",
  });
  await page.clock.runFor(recoveryDelay);
  expect(await errorState(page, field)).toEqual(errorsOff);
  expect((await countState(page, field)).visible).toBe("0 characters left");
  expect(
    await page
      .locator(`#${field.id}`)
      .evaluate((element) => element.form.checkValidity()),
  ).toBe(true);
}

async function expectFocusedText(page, name) {
  expect(await page.locator(":focus").innerText()).toBe(name);
}

/**
 * The consumer message form lets a person see and fix an over-limit message
 * before anything is stored. Submitting over the limit is blocked by the
 * browser, which returns focus to the field; after fixing it, the review step
 * shows the text, Edit returns to the field with the text kept, and only Send
 * records the message.
 */
async function expectReviewBeforeSend(page) {
  const field = textarea;
  const element = page.locator(`#${field.id}`);
  await typeCount(page, field, field.limit + 2);
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Review message");
  await page.keyboard.press("Enter");
  await expectFocus(page, field.id);
  expect(await page.locator("#message-review").isHidden()).toBe(true);
  expect(await page.evaluate(() => window.submissions)).toEqual([]);

  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text(field.limit - 1));
  expect(await element.inputValue()).toBe(text(field.limit - 1));
  expect((await countState(page, field)).visible).toBe("1 character left");
  // USWDS clears the custom validity error 100 ms after the fix.
  await expect
    .poll(() => element.evaluate((node) => node.validity.valid))
    .toBe(true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#message-summary").innerText()).toBe(
    text(field.limit - 1),
  );
  expect(await page.evaluate(() => window.submissions)).toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Edit message");
  await page.keyboard.press("Enter");
  await expectFocus(page, field.id);
  expect(await element.inputValue()).toBe(text(field.limit - 1));
  expect(await page.locator("#message-receipt").innerText()).toBe("");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Send message");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.submissions)).toEqual([
    [[field.id, text(field.limit - 1)]],
  ]);
  expect(await page.locator("#message-receipt").innerText()).toBe(
    `Message sent: ${text(field.limit - 1)}`,
  );
}

describe("text input", () => {
  test("[CC-E01] Passing the limit marks the field invalid, styles it as an error and says how many to remove", async ({
    page,
    openCharacterCount,
  }) => {
    await expectOverLimitIdentified(page, openCharacterCount, input);
  });

  test("[CC-E02] Removing the extra characters clears the invalid state and error styles", async ({
    page,
    openCharacterCount,
  }) => {
    await expectFixClearsError(page, openCharacterCount, input);
  });
});

describe("textarea", () => {
  test("[CC-E01] Passing the limit marks the field invalid, styles it as an error and says how many to remove", async ({
    page,
    openCharacterCount,
  }) => {
    await expectOverLimitIdentified(page, openCharacterCount, textarea);
  });

  test("[CC-E02] Removing the extra characters clears the invalid state and error styles", async ({
    page,
    openCharacterCount,
  }) => {
    await expectFixClearsError(page, openCharacterCount, textarea);
  });
});

describe("consumer review example", () => {
  test("[CC-E03] An over-limit message is blocked, then reviewed, corrected and sent only on request", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("review");
    await expectReviewBeforeSend(page);
  });

  /**
   * Scenario: the message form gets `novalidate`, so the browser sends an
   * over-limit message to review.
   * Expected: the review check rejects the form, and the review step shows the
   * over-limit text.
   */
  test(
    "[CC-E03] A form that sends over-limit text fails the review check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount("review");
      await page
        .locator("#message-form")
        .evaluate((form) => form.setAttribute("novalidate", ""));
      await expect(expectReviewBeforeSend(page)).rejects.toThrow(/to be/);
      expect(await page.locator("#message-review").isVisible()).toBe(true);
      expect(await page.locator("#message-summary").innerText()).toBe(
        text(textarea.limit + 2),
      );
    },
  );
});
