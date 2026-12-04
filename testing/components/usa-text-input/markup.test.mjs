import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import { fillFields } from "#components/usa-text-input/fields.mjs";

/** Submits the blank review form, so the consumer inserts both errors. */
async function showErrors(page) {
  await page.getByRole("button", { name: "Review text" }).click();
  expect(await page.locator(".usa-error-message").count()).toBe(2);
}

describe("consumer review example", () => {
  test("[TI-M01-consumer] The page keeps valid structure and unique IDs with the errors shown", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await showErrors(page);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  test("[TI-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await showErrors(page);
    await fillFields(page);
    await page.getByRole("button", { name: "Review text" }).click();
    await expectFocus(page, "review-heading");
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the blank review form is submitted, then the inserted error
   * message is given its field's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[TI-M01-consumer] A duplicated error message ID fails validation",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("review");
      await showErrors(page);
      await page
        .locator("#input-type-text-error")
        .evaluate((message) => message.setAttribute("id", "input-type-text"));
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});
