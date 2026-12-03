import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import {
  activeMatches,
  expectFocusMatches,
  focusedDescription,
} from "#support/focus.mjs";
import { forRow } from "#support/rows.mjs";
import {
  formatted,
  openCalendar,
} from "#components/usa-date-picker/calendar.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

/** Tab presses that cycle through every enabled calendar control twice. */
const trapPresses = 12;
const after = { start: end.input, end: "#after-date-range-picker" };
const examples = {
  default: {
    start: { displayed: "", previous: "2026-06-14" },
    end: { displayed: "", previous: "2026-06-14" },
  },
  "default-date": {
    start: { displayed: "03/06/1995", previous: "1995-03-05" },
    end: { displayed: "03/15/1995", previous: "1995-03-14" },
  },
  "restricted-date": {
    start: { displayed: "", previous: "1995-03-14" },
    end: { displayed: "", previous: "1995-03-14" },
  },
};

/**
 * Tab and Shift+Tab keep focus inside the open calendar of `picker`, so the
 * other picker, which the open start calendar can cover, is never focused.
 */
async function expectTabStaysInCalendar(page, picker) {
  for (const key of ["Tab", "Shift+Tab"])
    for (let press = 0; press < trapPresses; press += 1) {
      await page.keyboard.press(key);
      expect(
        await activeMatches(page, `${picker.openCalendar} *`),
        `Focus after ${key} ${press + 1} must stay in the ${picker.side} calendar, not on ${await focusedDescription(page)}`,
      ).toBe(true);
    }
}

/**
 * The calendar is closed, focus is on the field of `picker` holding
 * `displayed`, and Tab reaches its toggle and then the control after it.
 */
async function expectReturnedToField(page, picker, displayed) {
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
  await expectFocusMatches(page, picker.input);
  expect(
    await page.locator(picker.input).inputValue(),
    `${picker.side} field value`,
  ).toBe(displayed);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, picker.toggle);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, after[picker.side]);
}

/**
 * In each calendar, Tab stays inside it, then ArrowLeft and Escape close it
 * without committing.
 */
async function expectEscapeKeepsValues(page, open, variant) {
  for (const picker of [start, end])
    await forRow(`${picker.side} calendar`, async () => {
      await open(variant);
      await openCalendarByKeyboard(page, picker);
      await expectTabStaysInCalendar(page, picker);
      await page.keyboard.press("ArrowLeft");
      await expectFocusMatches(page, picker.focusedDate);
      await page.keyboard.press("Escape");
      await expectReturnedToField(
        page,
        picker,
        examples[variant][picker.side].displayed,
      );
    });
}

/** In each calendar, ArrowLeft and Enter commit the previous date. */
async function expectSelectionCommits(page, open, variant) {
  for (const picker of [start, end])
    await forRow(`${picker.side} calendar`, async () => {
      const { previous } = examples[variant][picker.side];
      await open(variant);
      await openCalendarByKeyboard(page, picker);
      await page.keyboard.press("ArrowLeft");
      expect(
        await page.locator(picker.focusedDate).getAttribute("data-value"),
        "Date to commit",
      ).toBe(previous);
      await page.keyboard.press("Enter");
      expect(
        await page.locator(picker.internal).inputValue(),
        `${picker.side} internal value`,
      ).toBe(previous);
      await expectReturnedToField(page, picker, formatted(previous));
    });
}

describe("default variant opened on June 15, 2026", () => {
  test("[DR-K04] In each calendar, Tab stays inside and Escape returns focus to its own field unchanged", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectEscapeKeepsValues(page, openDateRangePicker, "default");
  });

  test("[DR-K04] In each calendar, choosing June 14 returns focus to its own field and Tab moves on", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectSelectionCommits(page, openDateRangePicker, "default");
  });
});

describe("default-date variant with the March 6 to 15, 1995 range", () => {
  test("[DR-K04] In each calendar, Tab stays inside and Escape returns focus to its own field unchanged", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectEscapeKeepsValues(page, openDateRangePicker, "default-date");
  });

  test("[DR-K04] In each calendar, choosing the previous date returns focus to its own field and Tab moves on", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectSelectionCommits(page, openDateRangePicker, "default-date");
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DR-K04] In each calendar, Tab stays inside and Escape returns focus to its own field unchanged", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectEscapeKeepsValues(page, openDateRangePicker, "restricted-date");
  });

  test("[DR-K04] In each calendar, choosing March 14 returns focus to its own field and Tab moves on", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectSelectionCommits(page, openDateRangePicker, "restricted-date");
  });
});
