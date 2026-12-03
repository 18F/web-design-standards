import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { expectFocus, tabTo } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { reviewErrors } from "#components/usa-text-input/fixture.mjs";
import {
  input,
  tabToField,
  textarea,
  typeInto,
} from "#components/usa-text-input/fields.mjs";

/** A second name the review test corrects the first one to. */
const correctedName = "Sam Rivera";

/** What the review step lists for the typed name and lines. */
const summaryFor = (name, lines) =>
  `Text input label: ${name}. Text area label: ${lines}.`;

/**
 * Whether the field is invalid and styled as an error with its label and
 * form group, the texts its aria-describedby resolves to, and whether its
 * error message is shown.
 */
const errorState = (page, field) =>
  page.locator(`#${field.id}`).evaluate((element) => {
    const message = document.getElementById(`${element.id}-error`);
    return {
      invalid: element.getAttribute("aria-invalid"),
      styled:
        element.classList.contains("usa-input--error") &&
        document
          .querySelector(`label[for="${element.id}"]`)
          .classList.contains("usa-label--error") &&
        element
          .closest(".usa-form-group")
          .classList.contains("usa-form-group--error"),
      description: (element.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent.trim()),
      messageShown: message?.checkVisibility() ?? false,
    };
  });

const errorShown = (field) => ({
  invalid: "true",
  styled: true,
  description: [reviewErrors[field.id]],
  messageShown: true,
});

const errorCleared = {
  invalid: null,
  styled: false,
  description: [],
  messageShown: false,
};

/** Tab to Review text, then Enter submits the form. */
async function submitForm(page) {
  await tabTo(page, '#review-form button[type="submit"]');
  await page.keyboard.press("Enter");
}

/**
 * Submitting the form with both fields blank keeps it out of review, marks
 * each field invalid, ties a visible error to each and moves focus to the
 * input.
 */
async function expectBlankFieldsIdentified(page) {
  await tabToField(page, textarea);
  await submitForm(page);
  await expectFocus(page, input.id);
  for (const field of [input, textarea]) {
    expect(await errorState(page, field), `${field.id} error state`).toEqual(
      errorShown(field),
    );
    expect(
      await page.getByText(reviewErrors[field.id]).isVisible(),
      `The ${field.id} error message must be visible`,
    ).toBe(true);
  }
  expect(
    await page.locator("#text-review").isHidden(),
    "The review step must stay hidden",
  ).toBe(true);
  expect(await page.evaluate(() => window.submissions), "Submissions").toEqual(
    [],
  );
}

/**
 * Each error names its field and what to enter. Spaces and punctuation keep
 * the error; a letter clears that field's error and moves focus to the field
 * still in error, and once both hold text the form goes to review.
 */
async function expectSuggestionFixesErrors(page) {
  await expectBlankFieldsIdentified(page);
  for (const field of [input, textarea]) {
    const label = await page.locator(`label[for="${field.id}"]`).innerText();
    const message = await page.locator(`#${field.id}-error`).innerText();
    expect(message, `${field.id} error message`).toContain(
      normalizeSpace(label),
    );
    expect(message, `${field.id} error message`).toContain("letter or number");
  }
  await page.keyboard.type(" - . ");
  await submitForm(page);
  await expectFocus(page, input.id);
  expect(await errorState(page, input), `${input.id} error state`).toEqual(
    errorShown(input),
  );
  await page.keyboard.type("A");
  await submitForm(page);
  await expectFocus(page, textarea.id);
  expect(await errorState(page, input), `${input.id} error state`).toEqual(
    errorCleared,
  );
  expect(
    await errorState(page, textarea),
    `${textarea.id} error state`,
  ).toEqual(errorShown(textarea));
  await page.keyboard.type(textarea.text);
  await submitForm(page);
  await expectFocus(page, "review-heading");
  for (const field of [input, textarea])
    expect(await errorState(page, field), `${field.id} error state`).toEqual(
      errorCleared,
    );
}

/**
 * The consumer form lets a person check and correct the text before it is
 * stored. A blank input is blocked; filled fields go to review, Edit returns
 * to the input with the text kept, a corrected name goes back to review, and
 * only Send records it.
 */
async function expectReviewBeforeSend(page) {
  await typeInto(page, textarea);
  await submitForm(page);
  expect(
    await page.locator("#text-review").isHidden(),
    "The review step must stay hidden while the input is blank",
  ).toBe(true);
  await expectFocus(page, input.id);

  await page.keyboard.type(input.text);
  await submitForm(page);
  await expectFocus(page, "review-heading");
  expect(
    await page.locator("#review-summary").textContent(),
    "Review summary",
  ).toBe(summaryFor(input.text, textarea.text));
  expect(await page.evaluate(() => window.submissions), "Submissions").toEqual(
    [],
  );

  await tabTo(page, "#edit-text");
  await page.keyboard.press("Enter");
  await expectFocus(page, input.id);
  expect(
    await page.locator(`#${input.id}`).inputValue(),
    `${input.id} value`,
  ).toBe(input.text);
  expect(
    await page.locator(`#${textarea.id}`).inputValue(),
    `${textarea.id} value`,
  ).toBe(textarea.text);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(correctedName);
  expect(
    await page.locator("#review-receipt").textContent(),
    "Review receipt",
  ).toBe("");

  await submitForm(page);
  await expectFocus(page, "review-heading");
  const corrected = summaryFor(correctedName, textarea.text);
  expect(
    await page.locator("#review-summary").textContent(),
    "Review summary",
  ).toBe(corrected);
  await tabTo(page, "#send-text");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.submissions), "Submissions").toEqual([
    [
      [input.id, correctedName],
      [textarea.id, textarea.text],
    ],
  ]);
  expect(
    await page.locator("#review-receipt").textContent(),
    "Review receipt",
  ).toBe(`Text sent. ${corrected}`);
}

describe("consumer review example", () => {
  test("[TI-E01] Submitting blank fields shows a linked error on each and moves focus to the first", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await expectBlankFieldsIdentified(page);
  });

  test("[TI-E02] Each error says what to enter and clears once its field holds a letter or number", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await expectSuggestionFixesErrors(page);
  });

  test("[TI-E03] A blank field is blocked, then the text is reviewed, corrected and sent only on request", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await expectReviewBeforeSend(page);
  });

  /**
   * Scenario: after the consumer shows its errors, the input loses the
   * aria-describedby that links its error message.
   * Expected: the linked error check rejects the input.
   */
  test(
    "[TI-E01] An error message not linked to its field fails the linked error check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("review");
      await page
        .locator("#review-form")
        .evaluate((form) =>
          form.addEventListener("submit", () =>
            form
              .querySelector("#input-type-text")
              .removeAttribute("aria-describedby"),
          ),
        );
      await expect(expectBlankFieldsIdentified(page)).rejects.toThrow(
        "input-type-text error state",
      );
    },
  );

  /**
   * Scenario: the input loses `required`, so the consumer form sends a blank
   * name to review.
   * Expected: the review check rejects the form, and the review step lists
   * the blank name.
   */
  test(
    "[TI-E03] A form that reviews a blank field fails the review check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("review");
      await page
        .locator(`#${input.id}`)
        .evaluate((field) => field.removeAttribute("required"));
      await expect(expectReviewBeforeSend(page)).rejects.toThrow(
        "The review step must stay hidden while the input is blank",
      );
      expect(await page.locator("#review-summary").textContent()).toBe(
        summaryFor("", textarea.text),
      );
    },
  );
});
