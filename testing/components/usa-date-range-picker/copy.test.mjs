import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

const navigationNames = [
  "Navigate back one year",
  "Navigate back one month",
  "Navigate forward one month",
  "Navigate forward one year",
];

/**
 * Each label names which end of the range it asks for, each hint gives the
 * date format in text, and each toggle and calendar navigation name says what
 * the button does rather than where it sits or what it looks like.
 */
async function expectShippedWording(page, { month, year }) {
  for (const picker of [start, end]) {
    expect(
      normalizeSpace(await page.locator(picker.label).innerText()),
      `${picker.side} label`,
    ).toBe(`Event ${picker.side} date`);
    expect(
      normalizeSpace(await page.locator(picker.hint).innerText()),
      `${picker.side} hint`,
    ).toBe("mm/dd/yyyy");
    expect(
      await page.locator(picker.toggle).getAttribute("aria-label"),
      `${picker.side} toggle name`,
    ).toBe("Toggle calendar");
    await openCalendarByKeyboard(page, picker);
    const calendar = page.locator(picker.openCalendar);
    for (const name of [
      ...navigationNames,
      `${month}. Select month`,
      `${year}. Select year`,
    ])
      expect(
        await calendar.getByRole("button", { name, exact: true }).count(),
        `${picker.side} "${name}" button count`,
      ).toBe(1);
    await page.keyboard.press("Escape");
  }
}

describe("default variant", () => {
  test(
    "[DR-C01] Both labels, format hints, toggles and calendar navigations carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await expectShippedWording(page, { month: "June", year: 2026 });
    },
  );
});

describe("default-date variant", () => {
  test(
    "[DR-C01] Both labels, format hints, toggles and calendar navigations carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await expectShippedWording(page, { month: "March", year: 1995 });
    },
  );
});
