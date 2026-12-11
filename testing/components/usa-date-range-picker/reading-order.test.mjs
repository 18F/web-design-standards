import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";
import { expectFocusMatches } from "#support/focus.mjs";
import { openView } from "#components/usa-date-picker/calendar.mjs";
import {
  calendarReading,
  dateViewItems,
  dateViewLines,
  days,
  expectReadingWithoutCss,
} from "#components/usa-date-picker/reading-order.mjs";
import {
  end,
  openCalendarByKeyboard,
  openEndAfterStart,
  start,
} from "#components/usa-date-range-picker/range.mjs";

/** The unstyled reading of one field: label, hint, field and toggle. */
const fieldItems = (side) => [
  `Event ${side} date`,
  "mm/dd/yyyy",
  `input#event-date-${side}`,
  "Toggle calendar",
];

/**
 * With every stylesheet removed and the calendar of `picker` open, both
 * fields and that calendar's month and year selections, weekday headers and
 * dates are visible, read in source order with the calendar after its own
 * toggle, and every text is real text.
 */
async function expectSourceOrderWithoutCss(page, picker, shown) {
  const calendarItems = calendarReading(shown);
  await expectReadingWithoutCss(
    page,
    "#date-range-picker-example",
    picker === start
      ? [...fieldItems("start"), ...calendarItems, ...fieldItems("end")]
      : [...fieldItems("start"), ...fieldItems("end"), ...calendarItems],
  );
}

const june2026 = ["31", ...days(1, 30), ...days(1, 4)];
const march1995 = [...days(26, 28), ...days(1, 31), "1"];

describe("default variant", () => {
  test("[DR-O01] Both fields and the open start calendar stay visible real text in reading order without CSS", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openCalendarByKeyboard(page, start);
    await expectSourceOrderWithoutCss(page, start, {
      month: "June",
      year: 2026,
      dates: june2026,
    });
  });

  test("[DR-O01] Both fields and the end calendar's range preview stay visible real text in reading order without CSS", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openEndAfterStart(page);
    await page.keyboard.press("ArrowRight");
    await expectSourceOrderWithoutCss(page, end, {
      month: "June",
      year: 2026,
      dates: june2026,
    });
  });

  test("[DR-O02] The start date view shows its controls, weekday headers and dates in reading order", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openCalendarByKeyboard(page, start);
    await expectReadingOrder(page.locator(dateViewItems(start.openCalendar)), {
      lines: dateViewLines,
    });
  });

  test("[DR-O02] The end date view previewing the range shows its controls, headers and dates in reading order", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openEndAfterStart(page);
    await page.keyboard.press("ArrowRight");
    await expectReadingOrder(page.locator(dateViewItems(end.openCalendar)), {
      lines: dateViewLines,
    });
  });

  test("[DR-O02] The end month and year views limited by the start date show their choices in reading order", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openEndAfterStart(page);
    for (const view of ["month", "year"]) {
      await openView(page, view, end.root);
      await expectReadingOrder(
        page.locator(`${end.openCalendar} .usa-date-picker__calendar__${view}`),
        { lines: [3, 3, 3, 3] },
      );
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, end.focusedDate);
    }
  });

  /**
   * Scenario: open the June 2026 end calendar after choosing a start date and
   * set dir="rtl" on its date table, so weekdays and dates are shown right to
   * left while the DOM still reads them left to right.
   * Expected: the reading order check rejects the calendar.
   */
  test(
    "[DR-O02] A date table shown right to left fails the reading order check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await openEndAfterStart(page);
      await page
        .locator(`${end.openCalendar} table`)
        .evaluate((table) => table.setAttribute("dir", "rtl"));
      await expect(
        expectReadingOrder(page.locator(dateViewItems(end.openCalendar)), {
          lines: dateViewLines,
        }),
      ).rejects.toThrow("Blocks must be shown in the order they are read");
    },
  );
});

describe("default-date variant", () => {
  test("[DR-O01] Both fields and the end calendar with the range stay visible real text in reading order without CSS", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    await expectSourceOrderWithoutCss(page, end, {
      month: "March",
      year: 1995,
      dates: march1995,
    });
  });

  test("[DR-O02] The end date view showing the range shows its controls, weekday headers and dates in reading order", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    await expectReadingOrder(page.locator(dateViewItems(end.openCalendar)), {
      lines: dateViewLines,
    });
  });
});
