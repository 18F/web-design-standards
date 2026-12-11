import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { activeMatches, expectFocusMatches } from "#support/focus.mjs";
import {
  formatted,
  openCalendar,
} from "#components/usa-date-picker/calendar.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

const tabOrder = [
  "#before-date-range-picker",
  start.input,
  start.toggle,
  end.input,
  end.toggle,
  "#after-date-range-picker",
];

/** The focused date of `picker` holds real focus and is enabled. */
async function focusedDateOf(page, picker) {
  expect(
    await page.locator(picker.focusedDate).count(),
    `Focused ${picker.side} date count`,
  ).toBe(1);
  expect(
    await activeMatches(page, picker.focusedDate),
    "Real keyboard focus must follow the marked date",
  ).toBe(true);
  expect(
    await page.locator(picker.focusedDate).isDisabled(),
    "The focused date must be enabled",
  ).toBe(false);
  return page.locator(picker.focusedDate).getAttribute("data-value");
}

/** Presses each key and expects the focused date to stay on `iso`. */
async function expectHeldAt(page, picker, keys, iso) {
  for (const key of keys) {
    await page.keyboard.press(key);
    expect(await focusedDateOf(page, picker), `Date after ${key}`).toBe(iso);
  }
}

/**
 * Enter on the focused date closes every calendar, fills the field and
 * internal input of `picker` and returns focus to its field.
 */
async function commitDate(page, picker, iso) {
  expect(await focusedDateOf(page, picker), "Date to commit").toBe(iso);
  await page.keyboard.press("Enter");
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
  expect(
    await page.locator(picker.input).inputValue(),
    `${picker.side} field value`,
  ).toBe(formatted(iso));
  expect(
    await page.locator(picker.internal).inputValue(),
    `${picker.side} internal value`,
  ).toBe(iso);
  await expectFocusMatches(page, picker.input);
}

describe("default variant opened on June 15, 2026", () => {
  test("[DR-K01] Tab visits the start field, its toggle, the end field and its toggle, and Shift+Tab reverses", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const selector of tabOrder) {
      await page.keyboard.press("Tab");
      await expectFocusMatches(page, selector);
    }
    for (const selector of tabOrder.toReversed().slice(1)) {
      await page.keyboard.press("Shift+Tab");
      await expectFocusMatches(page, selector);
    }
  });

  /**
   * Scenario: choose June 16 in the start calendar with the keyboard, then
   * open the end calendar and press keys that would move before June 16.
   * Expected: the end calendar opens on June 16, holds focus there and
   * commits a later date.
   */
  test("[DR-K02] A start date chosen by keyboard becomes the earliest date the end calendar reaches", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openCalendarByKeyboard(page, start);
    await page.keyboard.press("ArrowRight");
    await commitDate(page, start, "2026-06-16");
    await openCalendarByKeyboard(page, end);
    expect(await focusedDateOf(page, end), "End calendar opening date").toBe(
      "2026-06-16",
    );
    await expectHeldAt(
      page,
      end,
      ["ArrowLeft", "ArrowUp", "PageUp", "Shift+PageUp"],
      "2026-06-16",
    );
    for (let step = 0; step < 3; step += 1)
      await page.keyboard.press("ArrowRight");
    await commitDate(page, end, "2026-06-19");
    expect(
      await page.locator(start.input).inputValue(),
      "start field value",
    ).toBe("06/16/2026");
  });

  /**
   * Scenario: choose June 20 in the end calendar with the keyboard, then
   * open the start calendar and press keys that would move after June 20.
   * Expected: the start calendar opens on June 20, holds focus there and
   * commits an earlier date.
   */
  test("[DR-K03] An end date chosen by keyboard becomes the latest date the start calendar reaches", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openCalendarByKeyboard(page, end);
    for (let step = 0; step < 5; step += 1)
      await page.keyboard.press("ArrowRight");
    await commitDate(page, end, "2026-06-20");
    await openCalendarByKeyboard(page, start);
    expect(
      await focusedDateOf(page, start),
      "Start calendar opening date",
    ).toBe("2026-06-20");
    await expectHeldAt(
      page,
      start,
      ["ArrowRight", "ArrowDown", "PageDown", "Shift+PageDown"],
      "2026-06-20",
    );
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await commitDate(page, start, "2026-06-18");
    expect(await page.locator(end.input).inputValue(), "end field value").toBe(
      "06/20/2026",
    );
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DR-K02] A start date chosen by keyboard narrows the end calendar inside the allowed dates", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("restricted-date");
    await openCalendarByKeyboard(page, start);
    expect(
      await focusedDateOf(page, start),
      "Start calendar opening date",
    ).toBe("1995-03-15");
    for (let step = 0; step < 5; step += 1)
      await page.keyboard.press("ArrowLeft");
    await commitDate(page, start, "1995-03-10");
    await openCalendarByKeyboard(page, end);
    await expectHeldAt(page, end, ["ArrowLeft", "PageUp"], "1995-03-10");
    await page.keyboard.press("End");
    expect(await focusedDateOf(page, end), "Date after End").toBe("1995-03-11");
    await page.keyboard.press("PageDown");
    await expectHeldAt(page, end, ["ArrowRight", "PageDown"], "1995-03-15");
    await commitDate(page, end, "1995-03-15");
  });
});
