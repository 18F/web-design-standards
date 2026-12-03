import { describe } from "vitest";
import { test } from "#components/usa-character-count/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  input,
  text,
  textarea,
  typeCount,
} from "#components/usa-character-count/count.mjs";

describe("default variant", () => {
  test("[CC-A01] Axe reports no violations under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, 3);
    await expectNoAxeViolations(page);
  });

  test("[CC-A01] Axe reports no violations over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, input.limit + 2);
    await expectFocus(page, input.id);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[CC-A01] Axe reports no violations", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[CC-A01] Axe reports no violations", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[CC-A01] Axe reports no violations", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[CC-A01] Axe reports no violations", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("default", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[CC-A01] Axe reports no violations over the limit and during review", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("review");
    await typeCount(page, textarea, textarea.limit + 2);
    await expectNoAxeViolations(page);
    await page.locator(`#${textarea.id}`).fill(text(3));
    await page.getByRole("button", { name: "Review message" }).click();
    await expectNoAxeViolations(page);
  });
});
