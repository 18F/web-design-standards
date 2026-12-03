import { describe } from "vitest";
import { test } from "#components/usa-form/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  addressFields,
  fillFields,
  submitAddress,
  submitWithErrors,
  toggleButton,
} from "#components/usa-form/form.mjs";

describe("mailing address variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("mailing-address");
    await expectNoAxeViolations(page);
  });
});

describe("name variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("name");
    await expectNoAxeViolations(page);
  });
});

describe("reset password variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("reset-password");
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations with the passwords shown", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await toggleButton(page).click();
    await expectNoAxeViolations(page);
  });
});

describe("sign in variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("sign-in");
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations with the password shown", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await toggleButton(page).click();
    await expectNoAxeViolations(page);
  });
});

describe("spanish sign in variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("sign-in-spanish");
    await expectNoAxeViolations(page);
  });
});

describe("multiple sign in variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("sign-in-multiple");
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations at 320px", async ({
    page,
    openForm,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openForm("sign-in-multiple");
    await expectNoAxeViolations(page);
  });
});

describe("spanish multiple sign in variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("sign-in-multiple-spanish");
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations at 320px", async ({
    page,
    openForm,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openForm("sign-in-multiple-spanish");
    await expectNoAxeViolations(page);
  });
});

/**
 * WCAG 1.4.3 exempts text in an inactive component, and axe cannot tell that
 * the aria-hidden mask characters belong to the disabled input mask field, so
 * only that field's mask shell is skipped. Every rule stays on for the rest
 * of the collection.
 */
const inactiveMask = ["#ssnMask"];

describe("disabled variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("disabled");
    await expectNoAxeViolations(page, { exclude: inactiveMask });
  });
});

describe("error variant", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("error");
    await expectNoAxeViolations(page);
  });
});

describe("consumer validation example", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("validation");
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations with errors shown", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await submitWithErrors(page);
    await expectNoAxeViolations(page);
  });

  test("[FM-A01] Axe reports no violations after the address is saved", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await fillFields(page, addressFields);
    await submitAddress(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[FM-A01] Axe reports no violations with the review shown", async ({
    page,
    openForm,
  }) => {
    await openForm("review");
    await fillFields(page, addressFields);
    await submitAddress(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[FM-A01] Axe reports no violations", async ({ page, openForm }) => {
    await openForm("mailing-address", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});
