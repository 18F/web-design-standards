import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";
import {
  openByKeyboard,
  openCalendar,
} from "#components/usa-date-picker/calendar.mjs";
import {
  calendarReading,
  dateViewItems,
  dateViewLines,
  days,
  expectReadingWithoutCss,
} from "#components/usa-date-picker/reading-order.mjs";

/**
 * With every stylesheet removed and the calendar open, the label, hint,
 * field, toggle, month and year selections, weekday headers and dates are
 * visible, read in that order, and every text is real text.
 */
async function expectSourceOrderWithoutCss(page, shown) {
  await openByKeyboard(page);
  await expectReadingWithoutCss(page, "#date-picker-example", [
    "Appointment date",
    "mm/dd/yyyy",
    "input#appointment-date",
    "Toggle calendar",
    ...calendarReading(shown),
  ]);
}

describe("default variant", () => {
  test("[DP-O01] The field and open calendar stay visible real text in reading order without CSS", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectSourceOrderWithoutCss(page, {
      month: "June",
      year: 2026,
      dates: ["31", ...days(1, 30), ...days(1, 4)],
    });
  });

  test("[DP-O02] The date view shows its controls, weekday headers and dates in reading order", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page);
    await expectReadingOrder(page.locator(dateViewItems()), {
      lines: dateViewLines,
    });
  });

  test("[DP-O02] The month view shows its months in reading order", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page, "month");
    await expectReadingOrder(
      page.locator(`${openCalendar} .usa-date-picker__calendar__month`),
      { lines: [3, 3, 3, 3] },
    );
  });

  test("[DP-O02] The year view shows its years in reading order", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await openByKeyboard(page, "year");
    await expectReadingOrder(
      page.locator(`${openCalendar} .usa-date-picker__calendar__year`),
      { lines: [3, 3, 3, 3] },
    );
  });

  /**
   * Scenario: open the June 2026 calendar and set dir="rtl" on its date
   * table, so weekdays and dates are shown right to left while the DOM still
   * reads them left to right.
   * Expected: the reading order check rejects the calendar.
   */
  test(
    "[DP-O02] A date table shown right to left fails the reading order check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await openByKeyboard(page);
      await page
        .locator(`${openCalendar} table`)
        .evaluate((table) => table.setAttribute("dir", "rtl"));
      await expect(
        expectReadingOrder(page.locator(dateViewItems()), {
          lines: dateViewLines,
        }),
      ).rejects.toThrow("Blocks must be shown in the order they are read");
    },
  );
});

describe("default-date variant", () => {
  test("[DP-O01] The field and open calendar stay visible real text in reading order without CSS", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectSourceOrderWithoutCss(page, {
      month: "March",
      year: 1995,
      dates: [...days(26, 28), ...days(1, 31), "1"],
    });
  });

  test("[DP-O02] The date view shows its controls, weekday headers and dates in reading order", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await openByKeyboard(page);
    await expectReadingOrder(page.locator(dateViewItems()), {
      lines: dateViewLines,
    });
  });
});
