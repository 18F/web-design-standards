import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  openByKeyboard,
  openCalendar,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const navigationNames = [
  "Navigate back one year",
  "Navigate back one month",
  "Navigate forward one month",
  "Navigate forward one year",
];

/**
 * The label names the date being asked for, the hint gives the date format in
 * text, and the toggle and calendar navigation names say what each button does
 * rather than where it sits or what it looks like.
 */
async function expectShippedWording(page, { month, year }) {
  expect(
    normalizeSpace(await page.locator("#appointment-date-label").innerText()),
    "Label",
  ).toBe("Appointment date");
  expect(
    normalizeSpace(await page.locator("#appointment-date-hint").innerText()),
    "Hint",
  ).toBe("mm/dd/yyyy");
  expect(
    await page.locator(toggle).getAttribute("aria-label"),
    "Toggle name",
  ).toBe("Toggle calendar");
  await openByKeyboard(page);
  const calendar = page.locator(openCalendar);
  for (const name of [
    ...navigationNames,
    `${month}. Select month`,
    `${year}. Select year`,
  ])
    expect(
      await calendar.getByRole("button", { name, exact: true }).count(),
      `"${name}" button count`,
    ).toBe(1);
}

describe("default variant", () => {
  test(
    "[DP-C01] The label, format hint, toggle and calendar navigation carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await expectShippedWording(page, { month: "June", year: 2026 });
    },
  );
});

describe("default-date variant", () => {
  test(
    "[DP-C01] The label, format hint, toggle and calendar navigation carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default-date");
      await expectShippedWording(page, { month: "March", year: 1995 });
    },
  );
});
