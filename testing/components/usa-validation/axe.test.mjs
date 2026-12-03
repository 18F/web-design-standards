import { describe } from "vitest";
import { test } from "#components/usa-validation/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  code,
  comment,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

describe("default variant", () => {
  test("[VL-A01] Axe reports no violations before typing", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectNoAxeViolations(page);
  });

  test("[VL-A01] Axe reports no violations with every requirement met", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await typeValue(page, code, code.met);
    await expectNoAxeViolations(page);
  });
});

describe("textarea variant", () => {
  test("[VL-A01] Axe reports no violations before typing", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectNoAxeViolations(page);
  });

  test("[VL-A01] Axe reports no violations with every requirement met", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await typeValue(page, comment, comment.met);
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[VL-A01] Axe reports no violations", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[VL-A01] Axe reports no violations on the form and during review", async ({
    page,
    openValidation,
  }) => {
    await openValidation("review");
    await typeValue(page, code, code.unmet);
    await expectNoAxeViolations(page);
    await submitButton(page).click();
    await expectFocus(page, "review-heading");
    await expectNoAxeViolations(page);
  });
});

describe("consumer hint example", () => {
  test("[VL-A01] Axe reports no violations before typing", async ({
    page,
    openValidation,
  }) => {
    await openValidation("hint");
    await expectNoAxeViolations(page);
  });
});
