import { describe } from "vitest";
import { test } from "#components/usa-date-range-picker/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import {
  end,
  openCalendarByKeyboard,
  openEndAfterStart,
  start,
} from "#components/usa-date-range-picker/range.mjs";

describe("default variant", () => {
  test("[DR-A01] Axe reports no violations", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await expectNoAxeViolations(page);
  });

  test("[DR-A01] Axe reports no violations with the start calendar open", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openCalendarByKeyboard(page, start);
    await expectNoAxeViolations(page);
  });

  test("[DR-A01] Axe reports no violations with the range preview shown", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openEndAfterStart(page);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expectNoAxeViolations(page);
  });
});

describe("default-date variant", () => {
  test("[DR-A01] Axe reports no violations with the range shown in the start calendar", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, start);
    await expectNoAxeViolations(page);
  });

  test("[DR-A01] Axe reports no violations with the range shown in the end calendar", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    await expectNoAxeViolations(page);
  });
});

describe("restricted-date variant", () => {
  test("[DR-A01] Axe reports no violations with disabled dates shown", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("restricted-date");
    await openCalendarByKeyboard(page, end);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[DR-A01] Axe reports no violations", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[DR-A01] Axe reports no violations", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("aria-disabled");
    await expectNoAxeViolations(page);
  });
});
