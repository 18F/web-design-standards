import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  code,
  comment,
  statusId,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

/** Opens the review step for `value`, using the keyboard. */
async function reviewCode(page, value) {
  await typeValue(page, code, value);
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
  ).toBe(`Code: ${value}`);
}

describe("default variant", () => {
  test("[VL-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the status", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await typeValue(page, code, code.met);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  /**
   * Scenario: the code field's screen-reader status is given the field's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[VL-M01-consumer] A duplicated status ID fails validation",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page
        .locator(`#${statusId(code)}`)
        .evaluate((status) => status.setAttribute("id", "code"));
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});

describe("textarea variant", () => {
  test("[VL-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the status", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await typeValue(page, comment, comment.met);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});

describe("consumer review example", () => {
  test("[VL-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openValidation,
  }) => {
    await openValidation("review");
    await reviewCode(page, code.met);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});
