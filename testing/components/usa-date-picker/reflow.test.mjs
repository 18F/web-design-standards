import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectCalendarViewFits,
  expectFieldContentFits,
} from "#components/usa-date-picker/fit.mjs";
import {
  focusedChoice,
  focusedDate,
  formatted,
  input,
  internal,
  openByKeyboard,
  selectionButton,
} from "#components/usa-date-picker/calendar.mjs";

/**
 * The field fits, each calendar view opened with the keyboard fits, and
 * ArrowLeft then Enter commits `selected`, after which the field still fits.
 */
async function expectViewsFitWhileChoosing(page, selected) {
  await expectFieldContentFits(page);
  await openByKeyboard(page);
  await expectCalendarViewFits(page, "date");
  for (const view of ["month", "year"]) {
    await tabTo(page, selectionButton(view), { key: "Shift+Tab" });
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, focusedChoice(view));
    await expectCalendarViewFits(page, view);
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, focusedDate);
    await expectCalendarViewFits(page, "date");
  }
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, input);
  expect(await page.locator(input).inputValue(), "Field value").toBe(
    formatted(selected),
  );
  expect(await page.locator(internal).inputValue(), "Submitted value").toBe(
    selected,
  );
  await expectFieldContentFits(page);
}

describe("default variant", () => {
  test("[DP-R01] The field and every calendar view fit while choosing a date at 320px", async ({
    page,
    openDatePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDatePicker("default");
    await expectViewsFitWhileChoosing(page, "2026-06-14");
  });

  test("[DP-R02] Text spacing keeps the field and every calendar view readable while choosing a date at 320px", async ({
    page,
    openDatePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDatePicker("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectViewsFitWhileChoosing(page, "2026-06-14");
  });

  /**
   * Scenario: at 320px, give the calendar a fixed 600px width, then open it
   * with the keyboard.
   * Expected: the view fit check rejects the date view that runs past the
   * viewport.
   */
  test(
    "[DP-R01] A calendar fixed at 600px wide fails the view fit check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await page.setViewportSize(narrowViewport);
      await openDatePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar { width: 600px !important; max-width: none !important; }",
      });
      await openByKeyboard(page);
      await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
        "Calendar controls must be horizontally reachable",
      );
    },
  );

  /**
   * Scenario: at 320px with text spacing applied, fix each date button at
   * 20px tall with hidden overflow, then open the calendar with the keyboard.
   * Expected: the view fit check rejects the dates whose 24px lines are
   * clipped.
   */
  test(
    "[DP-R02] A date clipped to 20px under text spacing fails the view fit check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await page.setViewportSize(narrowViewport);
      await openDatePicker("default");
      await page.addStyleTag({
        content: `${textSpacingCss()} .usa-date-picker__calendar__date { height: 20px !important; padding: 0 !important; overflow: hidden !important; }`,
      });
      await openByKeyboard(page);
      await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
        "must have no clipped or hidden text",
      );
    },
  );
});

describe("default-date variant", () => {
  test("[DP-R01] The field and every calendar view fit while choosing a date at 320px", async ({
    page,
    openDatePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDatePicker("default-date");
    await expectViewsFitWhileChoosing(page, "1995-03-05");
  });

  test("[DP-R02] Text spacing keeps the field and every calendar view readable while choosing a date at 320px", async ({
    page,
    openDatePicker,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openDatePicker("default-date");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectViewsFitWhileChoosing(page, "1995-03-05");
  });
});
