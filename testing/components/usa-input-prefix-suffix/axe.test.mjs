import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import {
  card,
  errorCard,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";

describe("prefix variant", () => {
  test("[PS-A01] Axe reports no violations with a number typed in each field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await typeValue(page, card);
    await typeValue(page, errorCard);
    await expectNoAxeViolations(page);
  });
});

describe("disabled prefix variant", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled prefix variant", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix-aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("suffix variant", () => {
  test("[PS-A01] Axe reports no violations with a weight typed", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await typeValue(page, weight);
    await expectNoAxeViolations(page);
  });
});

describe("disabled suffix variant", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled suffix variant", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix-aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[PS-A01] Axe reports no violations", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer checkout example", () => {
  test("[PS-A01] Axe reports no violations with the error shown and during review", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("checkout");
    const submit = page.getByRole("button", { name: "Review payment" });
    await page.locator(`#${card.id}`).fill("4111");
    await submit.click();
    expect(await page.locator("#card-number-error").isVisible()).toBe(true);
    await expectNoAxeViolations(page);
    await page.locator(`#${card.id}`).fill(card.value);
    await submit.click();
    expect(await page.locator("#payment-review").isVisible()).toBe(true);
    await expectNoAxeViolations(page);
  });
});
