import { expect } from "vitest";
import { expectFocusMatches, tabToward } from "#support/focus.mjs";
import {
  calendar,
  focusedDate,
  input,
  internal,
  openCalendar,
  status,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

/** Selectors scoped to the start or end date picker of the range. */
const pickerParts = (side) => {
  const root = `.usa-date-range-picker__range-${side}`;
  return {
    side,
    root,
    input: `${root} ${input}`,
    internal: `${root} ${internal}`,
    toggle: `${root} ${toggle}`,
    calendar: `${root} ${calendar}`,
    openCalendar: `${root} ${openCalendar}`,
    focusedDate: `${root} ${focusedDate}`,
    status: `${root} ${status}`,
    label: `#event-date-${side}-label`,
    hint: `#event-date-${side}-hint`,
  };
};

export const start = pickerParts("start");
export const end = pickerParts("end");

/** The date button for `iso` in the open calendar of `picker`. */
export const dateButton = (picker, iso) =>
  `${picker.openCalendar} .usa-date-picker__calendar__date[data-value="${iso}"]`;

/** ISO dates from `first` to `last`, inclusive, in one month. */
export const daysOf = (month, first, last) =>
  Array.from(
    { length: last - first + 1 },
    (_, index) => `${month}-${String(first + index).padStart(2, "0")}`,
  );

/**
 * Tabs to the toggle of `picker`, opens its calendar with Enter and expects
 * that calendar, and only it, open with focus on its focused date.
 */
export async function openCalendarByKeyboard(page, picker) {
  await tabToward(page, picker.toggle);
  await page.keyboard.press("Enter");
  expect(
    await page.locator(picker.openCalendar).count(),
    `Open ${picker.side} calendar count`,
  ).toBe(1);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
  await expectFocusMatches(page, picker.focusedDate);
}

/**
 * From a fresh default variant, chooses June 16, 2026 in the start calendar
 * with the keyboard, then opens the end calendar, which starts its range
 * preview on June 16.
 */
export async function openEndAfterStart(page) {
  await openCalendarByKeyboard(page, start);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, start.input);
  await openCalendarByKeyboard(page, end);
  expect(
    await page.locator(end.focusedDate).getAttribute("data-value"),
    "End calendar opening date",
  ).toBe("2026-06-16");
}

/** Steps from June 16 to the June 19 end of the keyboard range preview. */
export const keyboardPreviewSteps = 3;

/**
 * From a fresh default variant, chooses June 16 as the start date and moves
 * the keyboard range preview in the end calendar to June 19.
 */
export async function previewByKeyboard(page) {
  await openEndAfterStart(page);
  for (let step = 0; step < keyboardPreviewSteps; step += 1)
    await page.keyboard.press("ArrowRight");
  expect(
    await page.locator(end.focusedDate).getAttribute("data-value"),
    "Preview end date",
  ).toBe("2026-06-19");
}

/**
 * Tabs into the field of `picker`, replaces its text with `text` and Tabs on
 * to the toggle, which commits the typed date.
 */
export async function typeDate(page, picker, text) {
  await tabToward(page, picker.input);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, picker.toggle);
}

/**
 * The ISO dates the open calendar of `picker` paints as the range start and
 * end dates, the within-range dates between them and the chosen date.
 */
export const rangeMarks = (page, picker) =>
  page.locator(picker.openCalendar).evaluate((element) => {
    const datesWith = (modifier) =>
      [
        ...element.querySelectorAll(
          `.usa-date-picker__calendar__date--${modifier}`,
        ),
      ].map((date) => date.dataset.value);
    return {
      rangeDate: datesWith("range-date"),
      start: datesWith("range-date-start"),
      end: datesWith("range-date-end"),
      within: datesWith("within-range"),
      selected: datesWith("selected"),
    };
  });
