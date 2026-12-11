import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectGridExposed } from "#components/usa-date-picker/grid.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

const fieldNames = { start: "Event start date", end: "Event end date" };
const rangeEnds = ["1995-03-06", "1995-03-15"];

/**
 * Each field is a textbox named by its own visible label and described by
 * its own format hint, each toggle is a named button that does not submit,
 * and the hidden internal inputs and closed calendars stay out of the
 * accessibility tree.
 */
async function expectFieldNamesAndRoles(page) {
  for (const picker of [start, end]) {
    const field = page.getByRole("textbox", {
      name: fieldNames[picker.side],
      exact: true,
    });
    expect(await field.count(), `Named ${picker.side} textbox count`).toBe(1);
    expect(
      await field.and(page.locator(picker.input)).count(),
      `The ${picker.side} external input must be the textbox named "${fieldNames[picker.side]}"`,
    ).toBe(1);
    expect(
      await field.evaluate((element) =>
        element
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent.trim())
          .join(" "),
      ),
      `${picker.side} field description`,
    ).toBe("mm/dd/yyyy");
    const toggle = page.locator(picker.toggle);
    expect(
      await toggle
        .and(page.getByRole("button", { name: "Toggle calendar", exact: true }))
        .count(),
      `The ${picker.side} toggle must be a button named Toggle calendar`,
    ).toBe(1);
    expect(
      await toggle.getAttribute("type"),
      `${picker.side} toggle type`,
    ).toBe("button");
    expect(
      await toggle.getAttribute("aria-haspopup"),
      `${picker.side} toggle popup`,
    ).toBe("true");
    expect(
      await page.locator(picker.internal).isVisible(),
      `The ${picker.side} internal input must stay hidden`,
    ).toBe(false);
    expect(
      await page.locator(picker.internal).getAttribute("aria-hidden"),
      `${picker.side} internal input aria-hidden`,
    ).toBe("true");
  }
  expect(
    await page.getByRole("application").count(),
    "The closed calendars must stay out of the accessibility tree",
  ).toBe(0);
}

/**
 * Every date shown in the open calendar of `picker` is exposed as disabled
 * exactly when it falls before `first` or after `last`, the accessibility
 * tree holds exactly that many disabled dates, and at least one date on each
 * side of every given limit is shown.
 */
async function expectLimits(page, picker, { first, last }) {
  const outsideLimits = (iso) =>
    (first !== undefined && iso < first) || (last !== undefined && iso > last);
  const dateButtons = page
    .locator(picker.openCalendar)
    .getByRole("gridcell")
    .getByRole("button");
  const dates = await dateButtons.evaluateAll((buttons) =>
    buttons.map((button) => [button.dataset.value, button.disabled]),
  );
  expect(dates.length, "Date count").toBeGreaterThanOrEqual(28);
  for (const [iso, disabled] of dates)
    expect(disabled, `Disabled state of ${iso}`).toBe(outsideLimits(iso));
  expect(
    await page
      .locator(picker.openCalendar)
      .getByRole("gridcell")
      .getByRole("button", { disabled: true })
      .count(),
    `Disabled ${picker.side} date count`,
  ).toBe(dates.filter(([iso]) => outsideLimits(iso)).length);
  for (const [limit, outside] of [
    [first, ([iso]) => iso < first],
    [last, ([iso]) => iso > last],
  ])
    if (limit !== undefined)
      expect(dates.some(outside), `A date past ${limit} must be shown`).toBe(
        true,
      );
}

/** Exactly the cells of the range start and end are exposed as selected. */
async function expectRangeEndsSelected(page, picker) {
  const selected = await page
    .locator(picker.openCalendar)
    .getByRole("gridcell", { selected: true })
    .getByRole("button")
    .evaluateAll((buttons) => buttons.map((button) => button.dataset.value));
  expect(selected, "Dates exposed as selected").toEqual(rangeEnds);
}

describe("default variant", () => {
  test("[DR-S01] Each field and toggle exposes its own name, role and format hint", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await expectFieldNamesAndRoles(page);
  });

  test("[DR-S04] Both calendar grids expose named navigation, weekday headers and dates", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const picker of [start, end]) {
      await openCalendarByKeyboard(page, picker);
      await expectGridExposed(page.locator(picker.openCalendar), "June", 2026);
      await page.keyboard.press("Escape");
    }
  });
});

describe("default-date variant", () => {
  test("[DR-S01] Each field and toggle exposes its own name, role and format hint", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await expectFieldNamesAndRoles(page);
  });

  test("[DR-S02] The end calendar exposes dates before the start date as disabled", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    await expectLimits(page, end, { first: "1995-03-06" });
  });

  test("[DR-S02] The start calendar exposes dates after the end date as disabled", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, start);
    await expectLimits(page, start, { last: "1995-03-15" });
  });

  /**
   * Scenario: open the end calendar of the March 6 to 15, 1995 range with
   * the keyboard and read which date cells are exposed as selected.
   * Expected: exactly March 6 and March 15 are exposed as selected, matching
   * the two range ends the calendar paints alike.
   */
  test(
    "[DR-S03] The end calendar exposes both ends of the range as selected",
    { tags: ["DR-RANGE-STATE-MISSING"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, end);
      await expectRangeEndsSelected(page, end);
    },
  );

  /**
   * Scenario: open the start calendar of the March 6 to 15, 1995 range with
   * the keyboard and read which date cells are exposed as selected.
   * Expected: exactly March 6 and March 15 are exposed as selected, matching
   * the two range ends the calendar paints alike.
   */
  test(
    "[DR-S03] The start calendar exposes both ends of the range as selected",
    { tags: ["DR-RANGE-STATE-MISSING"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, start);
      await expectRangeEndsSelected(page, start);
    },
  );
});

describe("restricted-date variant", () => {
  test("[DR-S01] Each field and toggle exposes its own name, role and format hint", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("restricted-date");
    await expectFieldNamesAndRoles(page);
  });

  test("[DR-S02] Both calendars expose dates outside the allowed dates as disabled", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("restricted-date");
    for (const picker of [start, end]) {
      await openCalendarByKeyboard(page, picker);
      await expectLimits(page, picker, {
        first: "1995-03-06",
        last: "1995-03-15",
      });
      await page.keyboard.press("Escape");
    }
  });
});
