import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import {
  input,
  internal,
  openByKeyboard,
  openCalendar,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";
import { expectGridExposed } from "#components/usa-date-picker/grid.mjs";

const selectedMarker = /\[(?:selected|pressed|checked)(?:=true)?\]/;

/**
 * The field is a textbox named by its visible label and described by the
 * format hint, the toggle is a named button that does not submit, and the
 * hidden internal input and closed calendar stay out of the accessibility
 * tree.
 */
async function expectFieldNamesAndRoles(page) {
  const field = page.getByRole("textbox", {
    name: "Appointment date",
    exact: true,
  });
  expect(await field.count(), "Named textbox count").toBe(1);
  expect(
    await field.and(page.locator(input)).count(),
    "The external input must be the named textbox",
  ).toBe(1);
  expect(
    await field.evaluate((element) =>
      element
        .getAttribute("aria-describedby")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent.trim())
        .join(" "),
    ),
    "Field description",
  ).toBe("mm/dd/yyyy");
  const button = page.getByRole("button", {
    name: "Toggle calendar",
    exact: true,
  });
  expect(
    await button.and(page.locator(toggle)).count(),
    "The toggle must be a button named Toggle calendar",
  ).toBe(1);
  expect(await button.getAttribute("type"), "Toggle type").toBe("button");
  expect(await button.getAttribute("aria-haspopup"), "Toggle popup").toBe(
    "true",
  );
  expect(
    await page.locator(internal).isVisible(),
    "The internal input must stay hidden",
  ).toBe(false);
  expect(
    await page.locator(internal).getAttribute("aria-hidden"),
    "Internal input aria-hidden",
  ).toBe("true");
  expect(
    await page.getByRole("application").count(),
    "The closed calendar must stay out of the accessibility tree",
  ).toBe(0);
}

/** The calendar opened with the keyboard exposes its grid structure. */
async function expectGridStructure(page, month, year) {
  await openByKeyboard(page);
  await expectGridExposed(page.locator(openCalendar), month, year);
}

/** Exactly the cell of `name` is exposed as selected. */
async function expectSelectedDate(page, name) {
  await openByKeyboard(page);
  const selected = page
    .locator(openCalendar)
    .getByRole("gridcell", { selected: true });
  expect(await selected.count(), "Selected cell count").toBe(1);
  expect(
    await selected.getByRole("button").getAttribute("aria-label"),
    "Selected date",
  ).toBe(name);
}

/** Exactly the button of `name` carries aria-current="date". */
async function expectToday(page, name) {
  await openByKeyboard(page);
  const today = page.locator(`${openCalendar} [aria-current]`);
  expect(await today.count(), "Current date count").toBe(1);
  expect(await today.getAttribute("aria-current"), "Current date type").toBe(
    "date",
  );
  expect(await today.getAttribute("aria-label"), "Current date").toBe(name);
}

/**
 * The dates of March 1995 from `first` to `last` are enabled buttons and
 * every other shown date is exposed as disabled.
 */
async function expectRestrictedDates(page, first, last) {
  await openByKeyboard(page);
  const dates = await page
    .locator(openCalendar)
    .getByRole("gridcell")
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => [
        button.getAttribute("aria-label"),
        button.disabled,
      ]),
    );
  expect(dates.length, "Date count").toBeGreaterThanOrEqual(28);
  for (const [name, disabled] of dates) {
    const day = Number(name.split(" ")[0]);
    const inRange = name.includes("March 1995") && day >= first && day <= last;
    expect(disabled, `Disabled state of ${name}`).toBe(!inRange);
  }
  expect(
    await page
      .locator(openCalendar)
      .getByRole("button", { name: "March 1995", disabled: false })
      .count(),
    "Enabled March 1995 date count",
  ).toBe(last - first + 1);
}

/**
 * The open month or year view exposes exactly one choice as selected and
 * that choice names the shown month or year.
 */
async function expectShownChoiceSelected(page, view, choice) {
  await openByKeyboard(page, view);
  const snapshot = await page.locator(openCalendar).ariaSnapshot();
  const selected = snapshot
    .split("\n")
    .filter((line) => selectedMarker.test(line));
  expect(
    selected.length,
    `Selected ${view} count in: ${snapshot.slice(0, 400)}`,
  ).toBe(1);
  expect(selected[0], `Selected ${view}`).toContain(`"${choice}"`);
}

describe("default variant", () => {
  test("[DP-S01] The field and toggle expose names, roles and the format hint", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectFieldNamesAndRoles(page);
  });

  test("[DP-S02] The calendar grid exposes named navigation, weekday headers and dates", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectGridStructure(page, "June", 2026);
  });

  test("[DP-S03] Today is exposed as the current date", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectToday(page, "15 June 2026 Monday");
  });

  /**
   * Scenario: open the month view from the June 2026 calendar with the
   * keyboard and read the accessibility tree of the open view.
   * Expected: exactly one month choice is exposed as selected, pressed or
   * checked, and it is June.
   */
  test(
    "[DP-S05] The month view exposes the shown month as selected",
    { tags: ["DP-MONTH-YEAR-STATE-MISSING"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await expectShownChoiceSelected(page, "month", "June");
    },
  );

  /**
   * Scenario: open the year view from the June 2026 calendar with the
   * keyboard and read the accessibility tree of the open view.
   * Expected: exactly one year choice is exposed as selected, pressed or
   * checked, and it is 2026.
   */
  test(
    "[DP-S05] The year view exposes the shown year as selected",
    { tags: ["DP-MONTH-YEAR-STATE-MISSING"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await expectShownChoiceSelected(page, "year", "2026");
    },
  );
});

describe("default-date variant", () => {
  test("[DP-S01] The field and toggle expose names, roles and the format hint", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectFieldNamesAndRoles(page);
  });

  test("[DP-S02] The calendar grid exposes named navigation, weekday headers and dates", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectGridStructure(page, "March", 1995);
  });

  test("[DP-S03] The chosen date is exposed as selected", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectSelectedDate(page, "6 March 1995 Monday");
  });
});

describe("range-date variant", () => {
  test("[DP-S01] The field and toggle expose names, roles and the format hint", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("range-date");
    await expectFieldNamesAndRoles(page);
  });
});

describe("restricted-date variant", () => {
  test("[DP-S01] The field and toggle expose names, roles and the format hint", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("restricted-date");
    await expectFieldNamesAndRoles(page);
  });

  test("[DP-S04] Dates outside the allowed range are exposed as disabled", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("restricted-date");
    await expectRestrictedDates(page, 6, 15);
  });
});
