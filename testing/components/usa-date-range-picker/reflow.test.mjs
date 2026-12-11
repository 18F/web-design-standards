import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectFocusMatches } from "#support/focus.mjs";
import { expectCalendarViewFits } from "#components/usa-date-picker/fit.mjs";
import { formatted, openView } from "#components/usa-date-picker/calendar.mjs";
import { expectFieldsFit } from "#components/usa-date-range-picker/fit.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

/**
 * Each calendar view of `picker` opened with the keyboard fits, and `key`
 * then Enter commits `selected`, after which both fields still fit.
 */
async function expectViewsFitWhileChoosing(page, picker, key, selected) {
  await openCalendarByKeyboard(page, picker);
  await expectCalendarViewFits(page, "date");
  for (const view of ["month", "year"]) {
    await openView(page, view, picker.root);
    await expectCalendarViewFits(page, view);
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, picker.focusedDate);
    await expectCalendarViewFits(page, "date");
  }
  await page.keyboard.press(key);
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, picker.input);
  expect(
    await page.locator(picker.input).inputValue(),
    `${picker.side} field value`,
  ).toBe(formatted(selected));
  expect(
    await page.locator(picker.internal).inputValue(),
    `${picker.side} submitted value`,
  ).toBe(selected);
  await expectFieldsFit(page);
}

/**
 * Both fields fit, then the start calendar commits `startDate` with
 * ArrowLeft and the end calendar commits `endDate` with ArrowRight, checking
 * every view of each calendar on the way.
 */
async function expectRangeFitsWhileChoosing(page, startDate, endDate) {
  await expectFieldsFit(page);
  await expectViewsFitWhileChoosing(page, start, "ArrowLeft", startDate);
  await expectViewsFitWhileChoosing(page, end, "ArrowRight", endDate);
}

describe("default variant", () => {
  test("[DR-R01] Both fields and every view of both calendars fit while choosing a range at 320px", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDateRangePicker("default");
    await expectRangeFitsWhileChoosing(page, "2026-06-14", "2026-06-15");
  });

  test("[DR-R02] Text spacing keeps both fields and every calendar view readable while choosing a range at 320px", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDateRangePicker("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectRangeFitsWhileChoosing(page, "2026-06-14", "2026-06-15");
  });

  /**
   * Scenario: at 320px, give both calendars a fixed 600px width, then open
   * the end calendar with the keyboard.
   * Expected: the view fit check rejects the date view that runs past the
   * viewport.
   */
  test(
    "[DR-R01] A calendar fixed at 600px wide fails the view fit check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await page.setViewportSize(narrowViewport);
      await openDateRangePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar { width: 600px !important; max-width: none !important; }",
      });
      await openCalendarByKeyboard(page, end);
      await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
        "Calendar controls must be horizontally reachable",
      );
    },
  );

  /**
   * Scenario: at 320px with text spacing applied, fix each date button at
   * 20px tall with hidden overflow, then open the end calendar with the
   * keyboard.
   * Expected: the view fit check rejects the dates whose 24px lines are
   * clipped.
   */
  test(
    "[DR-R02] A date clipped to 20px under text spacing fails the view fit check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await page.setViewportSize(narrowViewport);
      await openDateRangePicker("default");
      await page.addStyleTag({
        content: `${textSpacingCss()} .usa-date-picker__calendar__date { height: 20px !important; padding: 0 !important; overflow: hidden !important; }`,
      });
      await openCalendarByKeyboard(page, end);
      await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
        "must have no clipped or hidden text",
      );
    },
  );
});

describe("default-date variant", () => {
  test("[DR-R01] Both fields and every view of both calendars fit while choosing a range at 320px", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDateRangePicker("default-date");
    await expectRangeFitsWhileChoosing(page, "1995-03-05", "1995-03-16");
  });

  test("[DR-R02] Text spacing keeps both fields and every calendar view readable while choosing a range at 320px", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDateRangePicker("default-date");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectRangeFitsWhileChoosing(page, "1995-03-05", "1995-03-16");
  });
});

describe("restricted-date variant", () => {
  test("[DR-R01] Both fields and every view of both calendars fit while choosing a range at 320px", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDateRangePicker("restricted-date");
    await expectRangeFitsWhileChoosing(page, "1995-03-14", "1995-03-15");
  });
});
