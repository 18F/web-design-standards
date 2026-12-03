import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectTargetSizeMinimum,
  pointerControls,
} from "#support/target-size.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  input,
  internal,
  openCalendar,
  selectionButton,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const viewports = [desktopContext.viewport, narrowViewport];
const nextMonth = `${openCalendar} .usa-date-picker__calendar__next-month`;
const monthLabel = `${openCalendar} ${selectionButton("month")}`;
const dateButton = (day) =>
  `${openCalendar} .usa-date-picker__calendar__date--current-month[data-day="${day}"]`;

/**
 * Each target holds an uncovered 24px square or meets the spacing exception
 * against every other control in the date picker.
 */
async function expectTargets(page, selector, minimumCount) {
  await expectTargetSizeMinimum(page.locator(selector), {
    others: page.locator(".usa-date-picker").locator(pointerControls),
    minimumCount,
  });
}

/** Opens `variant` in `viewport` and opens its calendar with a click. */
async function openCalendarAt(page, openDatePicker, variant, viewport) {
  await page.setViewportSize(viewport);
  await openDatePicker(variant);
  await expectTargets(page, `${input}, ${toggle}`, 2);
  await page.locator(toggle).click();
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
}

/**
 * The fields whose visible labels must name them, and the open calendar's
 * buttons whose names must contain their visible text.
 */
const labelledControls = (page) => ({
  fields: ["Appointment date"],
  buttons: page.locator(`${openCalendar} button`),
});

const calendarCount = (page) => page.locator(openCalendar).count();

/**
 * Pressing the toggle and dragging off before release leaves the calendar
 * closed, and a press released on the toggle opens it.
 */
async function expectToggleActsOnRelease(page) {
  const pending = async () =>
    expect(await calendarCount(page), "Open calendar count on press").toBe(0);
  await pressAndRelease(page, page.locator(toggle), true, pending);
  expect(await calendarCount(page), "Open calendar count after drag").toBe(0);
  await pressAndRelease(page, page.locator(toggle), false, pending);
  expect(await calendarCount(page), "Open calendar count on release").toBe(1);
}

describe("default variant", () => {
  test("[DP-P01] The field, toggle and date view buttons are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openDatePicker,
  }) => {
    for (const viewport of viewports) {
      await openCalendarAt(page, openDatePicker, "default", viewport);
      await expectTargets(page, `${openCalendar} button`, 41);
    }
  });

  test("[DP-P01] Month and year buttons are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openDatePicker,
  }) => {
    for (const viewport of viewports) {
      await openCalendarAt(page, openDatePicker, "default", viewport);
      await page.locator(monthLabel).click();
      await expectTargets(
        page,
        `${openCalendar} .usa-date-picker__calendar__month`,
        12,
      );
      await page
        .locator(`${openCalendar} .usa-date-picker__calendar__month--selected`)
        .click();
      await page.locator(`${openCalendar} ${selectionButton("year")}`).click();
      await expectTargets(page, `${openCalendar} button`, 14);
    }
  });

  test("[DP-P02] The toggle opens the calendar only when the mouse is released on it", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectToggleActsOnRelease(page);
  });

  test("[DP-P02] A date is chosen only when the mouse is released on it", async ({
    page,
    openDatePicker,
  }) => {
    const pending = async () => {
      expect(await page.locator(input).inputValue(), "Field value").toBe("");
      expect(await calendarCount(page), "Open calendar count").toBe(1);
    };
    await openDatePicker("default");
    await page.locator(toggle).click();
    await pressAndRelease(page, page.locator(dateButton(16)), true, pending);
    await pending();
    await pressAndRelease(page, page.locator(dateButton(16)), false, pending);
    expect(await page.locator(input).inputValue(), "Field value").toBe(
      "06/16/2026",
    );
    expect(await page.locator(internal).inputValue(), "Submitted value").toBe(
      "2026-06-16",
    );
  });

  test("[DP-P02] The next month button changes the month only when the mouse is released on it", async ({
    page,
    openDatePicker,
  }) => {
    const shownMonth = async () =>
      normalizeSpace(await page.locator(monthLabel).innerText());
    const pending = async () =>
      expect(await shownMonth(), "Shown month on press").toBe("June");
    await openDatePicker("default");
    await page.locator(toggle).click();
    await pressAndRelease(page, page.locator(nextMonth), true, pending);
    expect(await calendarCount(page), "Open calendar count").toBe(1);
    expect(await shownMonth(), "Shown month after drag").toBe("June");
    await pressAndRelease(page, page.locator(nextMonth), false, pending);
    expect(await shownMonth(), "Shown month on release").toBe("July");
  });

  test("[DP-P03] Visible labels are part of the field and calendar button names", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await page.locator(toggle).click();
    await expectLabelsInNames(page, labelledControls(page));
    await page.locator(monthLabel).click();
    await expectLabelsInNames(page, labelledControls(page));
  });
});

describe("restricted-date variant", () => {
  test("[DP-P01] The enabled dates and navigation are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openDatePicker,
  }) => {
    for (const viewport of viewports) {
      await openCalendarAt(page, openDatePicker, "restricted-date", viewport);
      await expectTargets(page, `${openCalendar} button`, 3);
    }
  });
});

describe("negative controls", () => {
  /**
   * Scenario: shrink every calendar date to 16 by 16px with no gap between
   * them, then open the calendar with a click.
   * Expected: the target size check rejects the touching dates.
   */
  test(
    "[DP-P01] A calendar with touching 16px dates fails the target size check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date { width: 16px !important; height: 16px !important; min-width: 0 !important; padding: 0 !important; margin: 0 !important; }",
      });
      await page.locator(toggle).click();
      await expect(
        expectTargets(
          page,
          `${openCalendar} .usa-date-picker__calendar__date`,
          35,
        ),
      ).rejects.toThrow(/data-day|\.usa-date-picker__calendar__date/);
    },
  );

  /**
   * Scenario: a mousedown handler on the toggle clicks it, so the calendar
   * opens on press.
   * Expected: the release check fails because the calendar is open while
   * the mouse button is still down.
   */
  test(
    "[DP-P02] A toggle that opens on mouse down fails the release check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page
        .locator(toggle)
        .evaluate((button) =>
          button.addEventListener("mousedown", () => button.click()),
        );
      await expect(expectToggleActsOnRelease(page)).rejects.toThrow(
        "Open calendar count on press",
      );
    },
  );

  /**
   * Scenario: open the calendar and name June 16 "Tuesday", dropping the
   * visible day number from its name.
   * Expected: the label in name check rejects the date.
   */
  test(
    "[DP-P03] A date named only by its weekday fails the label in name check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.locator(toggle).click();
      await page
        .locator(dateButton(16))
        .evaluate((date) => date.setAttribute("aria-label", "Tuesday"));
      await expect(
        expectLabelsInNames(page, labelledControls(page)),
      ).rejects.toThrow('"Tuesday" lacks "16"');
    },
  );
});
