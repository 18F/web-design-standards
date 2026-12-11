import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  code,
  comment,
  expectSubmissions,
  fieldLocator,
  itemsFor,
  openPaused,
  statusPause,
  submitButton,
  summaryFor,
  tabToField,
  typeValue,
  validationState,
} from "#components/usa-validation/validation.mjs";

/** A code with an uppercase letter and no number, so one requirement is met. */
const partlyMetCode = "A";

/**
 * On a paused clock, type `value` and let typing pause. Each requirement the
 * value leaves unmet stays listed in visible text, without the met class, and
 * its item and the status call it incomplete; each requirement it meets is
 * called complete.
 */
async function expectUnmetIdentified(page, field, value) {
  await tabToField(page, field);
  await page.keyboard.type(value);
  await page.clock.runFor(statusPause);
  expect(
    await validationState(page, field),
    `State after typing "${value}"`,
  ).toEqual({
    value,
    items: itemsFor(field, value),
    status: summaryFor(field, value),
  });
  const unmet = field.requirements.filter(
    (requirement) => !requirement.pattern.test(value),
  );
  expect(unmet.length, "Unmet requirements").toBeGreaterThan(0);
  for (const requirement of unmet) {
    const item = page.locator(
      `#${field.listId} [data-validator="${requirement.validator}"]`,
    );
    expect(
      await item.isVisible(),
      `"${requirement.text}" must stay visible while unmet`,
    ).toBe(true);
    expect(normalizeSpace(await item.innerText()), "Unmet item text").toBe(
      requirement.text,
    );
  }
}

/**
 * On a paused clock, type the value that meets every requirement, then delete
 * it with Backspace. Each key changes the items at once and the status follows
 * once typing pauses: every requirement is complete with the value and
 * incomplete again without it, and focus stays in the field.
 */
async function expectFixAndUndo(page, field) {
  await tabToField(page, field);
  await page.keyboard.type(field.met);
  expect(
    (await validationState(page, field)).items,
    "Items once every requirement is met",
  ).toEqual(itemsFor(field, field.met));
  await page.clock.runFor(statusPause);
  expect(
    (await validationState(page, field)).status,
    "Status once every requirement is met",
  ).toBe(summaryFor(field, field.met));
  for (let key = 0; key < field.met.length; key += 1)
    await page.keyboard.press("Backspace");
  expect(
    (await validationState(page, field)).items,
    "Items once the value is deleted",
  ).toEqual(itemsFor(field, ""));
  await page.clock.runFor(statusPause);
  expect(
    (await validationState(page, field)).status,
    "Status once the value is deleted",
  ).toBe(summaryFor(field, ""));
  await expectFocus(page, field.id);
}

async function expectFocusedText(page, text) {
  expect(
    normalizeSpace(await page.locator(":focus").innerText()),
    "Focused control text",
  ).toBe(text);
}

/**
 * The consumer code form lets a person check and correct a code before it is
 * sent. Submit code shows the review with the code and sends nothing; Edit
 * code returns to the field with the code kept, the requirement list still
 * marks what is unmet, and only Send code records the corrected code.
 */
async function expectReviewBeforeSend(page) {
  await typeValue(page, code, code.unmet);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submitButton(page)),
    "Submit code must have focus after Tab from the field",
  ).toBe(true);
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(
    await page.locator("#code-summary").innerText(),
    "Review summary",
  ).toBe(`Code: ${code.unmet}`);
  await expectSubmissions(page, [], "Submissions before Send code");

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Edit code");
  await page.keyboard.press("Enter");
  await expectFocus(page, code.id);
  expect(
    await validationState(page, code),
    "State after Edit code returns to the field",
  ).toEqual({
    value: code.unmet,
    items: itemsFor(code, code.unmet),
    status: summaryFor(code, code.unmet),
  });

  await typeValue(page, code, code.met);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(
    await page.locator("#code-summary").innerText(),
    "Review summary after correction",
  ).toBe(`Code: ${code.met}`);
  await expectSubmissions(page, [], "Submissions before Send code");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Send code");
  await page.keyboard.press("Enter");
  await expectSubmissions(
    page,
    [[[code.id, code.met]]],
    "Submissions after Send code",
  );
  expect(await page.locator("#code-receipt").innerText(), "Receipt").toBe(
    `Code sent. Code: ${code.met}`,
  );
}

describe("default variant", () => {
  test("[VL-E01] Each unmet requirement stays listed in text and its item is named incomplete", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, code);
    await expectUnmetIdentified(page, code, partlyMetCode);
  });

  test("[VL-E02] Meeting every requirement reports each complete and deleting the text reverts them", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, code);
    await expectFixAndUndo(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-E01] Each unmet requirement stays listed in text and its item is named incomplete", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, comment);
    await expectUnmetIdentified(page, comment, comment.unmet);
  });

  test("[VL-E02] Meeting every requirement reports each complete and deleting the text reverts them", async ({
    page,
    openValidation,
  }) => {
    await openPaused(page, openValidation, comment);
    await expectFixAndUndo(page, comment);
  });
});

describe("consumer review example", () => {
  test("[VL-E03] A code is reviewed, corrected and sent only on request", async ({
    page,
    openValidation,
  }) => {
    await openValidation("review");
    await expectReviewBeforeSend(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: an input listener that runs after USWDS checks every
   * requirement item, met or not.
   * Expected: the identification check rejects the unmet number requirement
   * shown as met.
   */
  test(
    "[VL-E01] A list that checks every item fails the identification check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, code);
      await page.evaluate(() =>
        window.addEventListener("input", () =>
          document
            .querySelectorAll("#validate-code li")
            .forEach((item) =>
              item.classList.add("usa-checklist__item--checked"),
            ),
        ),
      );
      await expect(
        expectUnmetIdentified(page, code, partlyMetCode),
      ).rejects.toThrow('State after typing "A"');
    },
  );

  /**
   * Scenario: a capture listener stops every input event on the code field
   * before USWDS sees it.
   * Expected: the correction check rejects the list that never marks a met
   * requirement.
   */
  test(
    "[VL-E02] A list that ignores typing fails the correction check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openPaused(page, openValidation, code);
      await fieldLocator(page, code).evaluate((field) =>
        window.addEventListener(
          "input",
          (event) => {
            if (event.target === field) event.stopImmediatePropagation();
          },
          true,
        ),
      );
      await expect(expectFixAndUndo(page, code)).rejects.toThrow(
        "Items once every requirement is met",
      );
    },
  );

  /**
   * Scenario: a capture submit listener records the code form as sent the
   * moment Submit code is pressed, before the review.
   * Expected: the review check rejects the code sent before Send code.
   */
  test(
    "[VL-E03] A form that sends on Submit code fails the review check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("review");
      await page.evaluate(() =>
        document.addEventListener(
          "submit",
          (event) =>
            window.submissions.push([...new FormData(event.target).entries()]),
          true,
        ),
      );
      await expect(expectReviewBeforeSend(page)).rejects.toThrow(
        "Submissions before Send code",
      );
    },
  );
});
