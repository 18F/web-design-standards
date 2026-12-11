import { describe } from "vitest";
import { test } from "#components/usa-time-picker/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { showError } from "#support/forms.mjs";
import { expectPopup, input } from "#components/usa-combo-box/assertions.mjs";
import {
  chooseTime,
  enterTimePicker,
} from "#components/usa-time-picker/assertions.mjs";

describe("default variant", () => {
  test("[TP-A01] Axe reports no violations", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await expectNoAxeViolations(page);
  });

  test("[TP-A01] Axe reports no violations with the list open", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await input(page).click();
    await expectPopup(page, true);
    await expectNoAxeViolations(page);
  });

  test("[TP-A01] Axe reports no violations with a time chosen", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default");
    await enterTimePicker(page);
    await chooseTime(page, "4p", "4:00pm");
    await expectNoAxeViolations(page);
  });
});

describe("default value variant", () => {
  test("[TP-A01] Axe reports no violations", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("default-value");
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[TP-A01] Axe reports no violations", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[TP-A01] Axe reports no violations", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("limits configuration", () => {
  test("[TP-A01] Axe reports no violations with the list open", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("limits");
    await input(page).click();
    await expectPopup(page, true);
    await expectNoAxeViolations(page);
  });
});

describe("consumer validation example", () => {
  test("[TP-A01] Axe reports no violations with the error shown", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("validation");
    await showError(page, "appointment-time");
    await expectNoAxeViolations(page);
  });
});
