import { describe } from "vitest";
import { test } from "#components/usa-modal/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { openByClick } from "#components/usa-modal/dialog.mjs";

describe("default variant", () => {
  test("[MD-A01] Axe reports no violations with the dialog open", async ({
    page,
    openModal,
  }) => {
    await openByClick(page, openModal, "default");
    await expectNoAxeViolations(page);
  });
});

describe("large variant", () => {
  test("[MD-A01] Axe reports no violations with the dialog open", async ({
    page,
    openModal,
  }) => {
    await openByClick(page, openModal, "large");
    await expectNoAxeViolations(page);
  });
});

describe("forced-action variant", () => {
  test("[MD-A01] Axe reports no violations with the dialog open", async ({
    page,
    openModal,
  }) => {
    await openByClick(page, openModal, "forced-action");
    await expectNoAxeViolations(page);
  });
});

describe("nested-form variant", () => {
  test("[MD-A01] Axe reports no violations with the dialog open", async ({
    page,
    openModal,
  }) => {
    await openByClick(page, openModal, "nested-form");
    await expectNoAxeViolations(page);
  });
});
