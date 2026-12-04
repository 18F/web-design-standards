import { describe } from "vitest";
import { test } from "#components/usa-combo-box/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { showError } from "#support/forms.mjs";
import {
  chooseByKeyboard,
  enterCombo,
  expectPopup,
  input,
} from "#components/usa-combo-box/assertions.mjs";

describe("default variant", () => {
  test("[CX-A01] Axe reports no violations", async ({ page, openComboBox }) => {
    await openComboBox("default");
    await expectNoAxeViolations(page);
  });

  test("[CX-A01] Axe reports no violations with the list open", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await input(page).click();
    await expectPopup(page, true);
    await expectNoAxeViolations(page);
  });

  test("[CX-A01] Axe reports no violations with a value chosen", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await enterCombo(page);
    await chooseByKeyboard(page, "blackb");
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[CX-A01] Axe reports no violations", async ({ page, openComboBox }) => {
    await openComboBox("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("multiple variant", () => {
  test("[CX-A01] Axe reports no violations", async ({ page, openComboBox }) => {
    await openComboBox("multiple");
    await expectNoAxeViolations(page);
  });
});

describe("consumer validation example", () => {
  test("[CX-A01] Axe reports no violations with the error shown", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("validation");
    await showError(page, "combo");
    await expectNoAxeViolations(page);
  });
});
