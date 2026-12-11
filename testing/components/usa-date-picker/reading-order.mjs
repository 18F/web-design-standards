import { expect } from "vitest";
import { removeAuthorStyles } from "#support/layout.mjs";
import { openCalendar } from "#components/usa-date-picker/calendar.mjs";

const weekdayLetters = ["S", "M", "T", "W", "T", "F", "S"];

/**
 * The labels, hints, fields and toggles, then the open calendar's month and
 * year selections, weekday headers and dates.
 */
const unstyledItems = `.usa-label, .usa-hint, .usa-date-picker__external-input, .usa-date-picker__button, ${openCalendar} :is(.usa-date-picker__calendar__month-selection, .usa-date-picker__calendar__year-selection, th, .usa-date-picker__calendar__date)`;

/** Items per line of a date view: navigation, weekday headers, then weeks. */
export const dateViewLines = [6, 7, 7, 7, 7, 7, 7];

/** The buttons and weekday headers of the date view in `calendar`. */
export const dateViewItems = (calendar = openCalendar) =>
  `${calendar} button, ${calendar} th`;

/** Day numbers `first` to `last` as strings. */
export const days = (first, last) =>
  Array.from({ length: last - first + 1 }, (_, index) => String(first + index));

/** The unstyled reading of a calendar showing `dates` of `month` `year`. */
export const calendarReading = ({ month, year, dates }) => [
  month,
  String(year),
  ...weekdayLetters,
  ...dates,
];

/**
 * With every stylesheet removed, the labels, hints, fields, toggles and open
 * calendar text inside `example` read as `expected`, with a field as
 * `input#id`, are all visible and are real text with no images.
 */
export async function expectReadingWithoutCss(page, example, expected) {
  await removeAuthorStyles(page);
  const region = page.locator(example);
  const items = region.locator(unstyledItems);
  expect(
    await items.evaluateAll((elements) =>
      elements.map((element) =>
        element.tagName === "INPUT"
          ? `input#${element.id}`
          : element.textContent.trim() || element.getAttribute("aria-label"),
      ),
    ),
    "Unstyled reading order",
  ).toEqual(expected);
  expect(await region.locator("img, svg, canvas").count(), "Image count").toBe(
    0,
  );
  for (const [index, item] of (await items.all()).entries())
    expect(await item.isVisible(), `Item ${index + 1} must be visible`).toBe(
      true,
    );
}
