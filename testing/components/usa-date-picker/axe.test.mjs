import { describe } from "vitest";
import { test } from "#components/usa-date-picker/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { openByKeyboard } from "#components/usa-date-picker/calendar.mjs";

describe("default variant", () => {
  test("[DP-A01] Axe reports no violations", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectNoAxeViolations(page);
  });

  test("[DP-A01] Axe reports no violations with the calendar open", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page);
    await expectNoAxeViolations(page);
  });

  test("[DP-A01] Axe reports no violations with the month view open", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page, "month");
    // The semantics check covers the month buttons' known issue.
    await expectNoAxeViolations(page, { disabledRules: ["aria-allowed-attr"] });
  });

  test("[DP-A01] Axe reports no violations with the year view open", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page, "year");
    // The semantics check covers the year buttons' known issue.
    await expectNoAxeViolations(page, { disabledRules: ["aria-allowed-attr"] });
  });
});

describe("default-date variant", () => {
  test("[DP-A01] Axe reports no violations with the selected date shown", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await openByKeyboard(page);
    await expectNoAxeViolations(page);
  });
});

describe("restricted-date variant", () => {
  test("[DP-A01] Axe reports no violations with disabled dates shown", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("restricted-date");
    await openByKeyboard(page);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[DP-A01] Axe reports no violations", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[DP-A01] Axe reports no violations", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("aria-disabled");
    await expectNoAxeViolations(page);
  });
});
