import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { checkoutErrorText } from "#components/usa-input-prefix-suffix/fixture.mjs";
import {
  card,
  input,
  tabToField,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/** Too few digits for any card. */
const shortNumber = "4111";

/** A second card number the review test corrects the first one to. */
const correctedNumber = "5500000000000004";

/**
 * Whether the card field is invalid and its group styled as an error, the
 * texts its aria-describedby resolves to, and whether the error and the
 * review step are shown.
 */
const errorState = (page) =>
  input(page, card).evaluate((element) => ({
    invalid: element.getAttribute("aria-invalid"),
    styled: element.parentElement.classList.contains("usa-input-group--error"),
    description: (element.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent.trim()),
    errorShown: document.getElementById("card-number-error").checkVisibility(),
    reviewShown: document.getElementById("payment-review").checkVisibility(),
  }));

const errorShown = {
  invalid: "true",
  styled: true,
  description: [checkoutErrorText],
  errorShown: true,
  reviewShown: false,
};

/** The card numbers the checkout has sent. */
const payments = (page) => page.evaluate(() => window.payments);

async function expectFocusedText(page, name) {
  expect(await page.locator(":focus").innerText()).toBe(name);
}

/** Tab from the field to Review payment, then Enter submits the form. */
async function submitFromField(page) {
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Review payment");
  await page.keyboard.press("Enter");
}

/** Tabs to the card field and types `number`. */
async function typeNumber(page, number) {
  await tabToField(page, card, { limit: 1 });
  await page.keyboard.type(number);
}

/**
 * Submitting a number too short for any card keeps it out of review, marks
 * the field invalid and its group as an error, ties the visible error to the
 * field and returns focus there with the typed value kept.
 */
async function expectShortNumberIdentified(page) {
  await typeNumber(page, shortNumber);
  await submitFromField(page);
  await expectFocus(page, card.id);
  expect(await errorState(page)).toEqual(errorShown);
  expect(await page.getByText(checkoutErrorText).isVisible()).toBe(true);
  expect(await input(page, card).inputValue()).toBe(shortNumber);
  expect(await payments(page), "Payments").toEqual([]);
}

/**
 * The error states how many digits the field accepts and that it takes no
 * spaces, the field's own pattern accepts such a number, and once the rest of
 * the number is typed, submitting removes the error, its link and the error
 * style.
 */
async function expectSuggestionFixesError(page) {
  await expectShortNumberIdentified(page);
  expect(
    checkoutErrorText,
    "The error must say how many digits the field accepts",
  ).toMatch(/\b15 or 16 digits\b/);
  const pattern = await input(page, card).getAttribute("pattern");
  expect(
    new RegExp(`^(?:${pattern})$`).test(card.value),
    `A 16 digit number must match the field pattern ${pattern}`,
  ).toBe(true);
  await page.keyboard.type(card.value.slice(shortNumber.length));
  expect(await input(page, card).inputValue()).toBe(card.value);
  await submitFromField(page);
  expect(await errorState(page)).toEqual({
    invalid: null,
    styled: false,
    description: [],
    errorShown: false,
    reviewShown: true,
  });
}

/**
 * The consumer checkout lets a person check and correct the card number
 * before paying. A short number is blocked; a complete one goes to review,
 * Edit card number returns to the field with the number kept, a retyped
 * number goes back to review, and only Pay now sends it.
 */
async function expectReviewBeforePay(page) {
  await typeNumber(page, shortNumber);
  await submitFromField(page);
  await expectFocus(page, card.id);
  expect(await page.locator("#payment-review").isHidden()).toBe(true);

  await page.keyboard.type(card.value.slice(shortNumber.length));
  await submitFromField(page);
  await expectFocus(page, "payment-review-heading");
  expect(await page.locator("#payment-summary").innerText()).toBe(
    `Card number: ${card.value}`,
  );
  expect(await payments(page), "Payments before Pay now").toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Edit card number");
  await page.keyboard.press("Enter");
  await expectFocus(page, card.id);
  expect(await input(page, card).inputValue()).toBe(card.value);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(correctedNumber);
  expect(await input(page, card).inputValue()).toBe(correctedNumber);
  expect(await page.locator("#payment-receipt").innerText()).toBe("");

  await submitFromField(page);
  await expectFocus(page, "payment-review-heading");
  expect(await page.locator("#payment-summary").innerText()).toBe(
    `Card number: ${correctedNumber}`,
  );
  expect(await payments(page), "Payments before Pay now").toEqual([]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Pay now");
  await page.keyboard.press("Enter");
  expect(await payments(page), "Payments").toEqual([correctedNumber]);
  expect(await page.locator("#payment-receipt").innerText()).toBe(
    `Payment sent with card number ${correctedNumber}`,
  );
}

describe("consumer checkout example", () => {
  test("[PS-E01] Submitting a short card number shows a linked error and returns focus to the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    await expectShortNumberIdentified(page);
  });

  test("[PS-E02] The error says how many digits the field accepts and clears once the number is complete", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    await expectSuggestionFixesError(page);
  });

  test("[PS-E03] A short number is blocked, then a complete one is reviewed, corrected and paid only on request", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    await expectReviewBeforePay(page);
  });

  /**
   * Scenario: the checkout also sends the card number whenever the form is
   * submitted, before the review step.
   * Expected: the review check rejects the checkout, because a payment is
   * recorded before Pay now.
   */
  test(
    "[PS-E03] A checkout that pays on submit fails the review check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("checkout");
      await page.locator("#checkout-form").evaluate((form) =>
        form.addEventListener("submit", () => {
          const field = form.querySelector("input");
          if (/^[0-9]{15,16}$/.test(field.value))
            window.payments.push(field.value);
        }),
      );
      await expect(expectReviewBeforePay(page)).rejects.toThrow(
        "Payments before Pay now",
      );
    },
  );
});
