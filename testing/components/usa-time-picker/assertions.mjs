import { expect } from "vitest";
import { isFocused } from "#support/focus.mjs";
import {
  enterCombo,
  expectComboContentFits,
  expectPopup,
  focusInput,
  input,
  list,
  option,
  select,
} from "#components/usa-combo-box/assertions.mjs";

export const timePickerLabel = "Appointment time";

export const timePickerHint =
  "Select a time from the dropdown. Type into the input to filter options.";

const lastMinuteOfDay = 24 * 60 - 1;

const timePickerText =
  "#time-picker-example label, #appointment-time-hint, #appointment-time-error-region:not([hidden]) #appointment-time-error";

/**
 * The option each time between `first` and `last` minutes after midnight
 * should produce, every `step` minutes: a 24-hour `HH:MM` value and an
 * `h:mmam` or `h:mmpm` name, the format USWDS documents for the list.
 */
export function timesBetween(first = 0, last = lastMinuteOfDay, step = 30) {
  const times = [];
  for (let minutes = first; minutes <= last; minutes += step) {
    const hour = Math.floor(minutes / 60);
    const minute = String(minutes % 60).padStart(2, "0");
    times.push({
      value: `${String(hour).padStart(2, "0")}:${minute}`,
      name: `${hour % 12 || 12}:${minute}${hour < 12 ? "am" : "pm"}`,
    });
  }
  return times;
}

export const enterTimePicker = (page) =>
  enterCombo(page, 0, { before: "before-time-picker" });

export const focusTimePicker = (page) =>
  focusInput(page, { before: "#before-time-picker" });

export const expectTimePickerContentFits = (page) =>
  expectComboContentFits(page, { text: timePickerText });

/** Replaces the query in the focused input with `query`, opening the list. */
export async function typeQuery(page, query) {
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.type(query);
  await expectPopup(page, true);
}

/**
 * The list highlights the option named `name` through aria-activedescendant
 * while DOM focus stays in the input.
 */
export async function expectHighlighted(page, name) {
  const highlighted = option(page, name);
  expect(await highlighted.count()).toBe(1);
  expect(await input(page).getAttribute("aria-activedescendant")).toBe(
    await highlighted.getAttribute("id"),
  );
  expect(await highlighted.getAttribute("class")).toContain(
    "usa-combo-box__list-option--focused",
  );
  expect(await isFocused(input(page))).toBe(true);
}

/**
 * Types `query`, expects it to highlight `name`, moves into the list with
 * ArrowDown and commits the time with `key`. Focus returns to the input with
 * the list closed.
 */
export async function chooseTime(page, query, name, key = "Enter") {
  await typeQuery(page, query);
  await expectHighlighted(page, name);
  await page.keyboard.press("ArrowDown");
  expect(await isFocused(option(page, name))).toBe(true);
  await page.keyboard.press(key);
  await expectPopup(page, false);
  expect(await isFocused(input(page))).toBe(true);
  expect(await input(page).inputValue()).toBe(name);
}

/**
 * The open list and the hidden select both offer exactly `times`, in order,
 * and each option announces its place in the list.
 */
export async function expectListedTimes(page, times) {
  const options = list(page).getByRole("option");
  expect(await options.allInnerTexts()).toEqual(times.map(({ name }) => name));
  expect(
    await options.evaluateAll((elements) =>
      elements.map((element) => [
        element.getAttribute("aria-posinset"),
        element.getAttribute("aria-setsize"),
        element.dataset.value,
      ]),
    ),
  ).toEqual(
    times.map(({ value }, index) => [
      String(index + 1),
      String(times.length),
      value,
    ]),
  );
  expect(
    await select(page)
      .locator("option")
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.value)
          .map((element) => ({ value: element.value, name: element.text })),
      ),
  ).toEqual(times);
}
