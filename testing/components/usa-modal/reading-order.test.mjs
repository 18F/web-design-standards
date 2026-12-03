import { describe } from "vitest";
import { test } from "#components/usa-modal/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import { expectRealTextInOrder } from "#support/reading-order.mjs";
import { openByClick, shipped } from "#components/usa-modal/dialog.mjs";

/**
 * With every stylesheet removed, the heading, prose, form fields and actions
 * are still visible real text, in reading order.
 */
async function expectSourceOrderWithoutCss(page, openModal, variant) {
  const { heading, description, actions } = shipped[variant];
  const dialog = await openByClick(page, openModal, variant);
  await removeAuthorStyles(page);
  const items = dialog.locator(
    "h2, .usa-prose > p, .usa-label, .usa-hint, .usa-date-picker__external-input, .usa-combo-box__input, .usa-modal__footer button",
  );
  const fields =
    variant === "nested-form"
      ? [
          "Appointment date",
          "mm/dd/yyyy",
          "input#appointment-date-modal",
          "Combobox",
          "input#CB-modal",
        ]
      : [];
  await expectRealTextInOrder(items, [
    heading,
    description,
    ...fields,
    ...actions,
  ]);
}

describe("default variant", () => {
  test("[MD-O01] Heading, prose and actions stay visible real text in reading order without CSS", async ({
    page,
    openModal,
  }) => {
    await expectSourceOrderWithoutCss(page, openModal, "default");
  });
});

describe("large variant", () => {
  test("[MD-O01] Heading, prose and actions stay visible real text in reading order without CSS", async ({
    page,
    openModal,
  }) => {
    await expectSourceOrderWithoutCss(page, openModal, "large");
  });
});

describe("forced-action variant", () => {
  test("[MD-O01] Heading, prose and actions stay visible real text in reading order without CSS", async ({
    page,
    openModal,
  }) => {
    await expectSourceOrderWithoutCss(page, openModal, "forced-action");
  });
});

describe("nested-form variant", () => {
  test("[MD-O01] Heading, prose, form fields and actions stay visible real text in reading order without CSS", async ({
    page,
    openModal,
  }) => {
    await expectSourceOrderWithoutCss(page, openModal, "nested-form");
  });
});
