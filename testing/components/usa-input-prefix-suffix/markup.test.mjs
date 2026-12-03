import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  card,
  input,
  tabToField,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/** Types `number` into the card field and submits it with Tab and Enter. */
async function submitNumber(page, number) {
  await tabToField(page, card, { limit: 1 });
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(number);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
}

describe("consumer checkout example", () => {
  test("[PS-M01-consumer] The page keeps valid structure and unique IDs with the error shown", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    await submitNumber(page, "4111");
    await expectFocus(page, card.id);
    expect(await page.locator("#card-number-error").isVisible()).toBe(true);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  test("[PS-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    await submitNumber(page, card.value);
    await expectFocus(page, "payment-review-heading");
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a short number is submitted, then the shown error message is
   * given the field's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[PS-M01-consumer] A duplicated error message ID fails validation",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("checkout");
      await submitNumber(page, "4111");
      await page
        .locator("#card-number-error")
        .evaluate((message, id) => message.setAttribute("id", id), card.id);
      expect(await input(page, card).count()).toBe(2);
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});
