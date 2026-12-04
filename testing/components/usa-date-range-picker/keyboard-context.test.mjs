import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import { openCalendar } from "#components/usa-date-picker/calendar.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
  typeDate,
} from "#components/usa-date-range-picker/range.mjs";

const submissionCount = (page) =>
  page.evaluate(() => window.submissions.length);

/**
 * Runs `interact` on the default date range picker in the consumer form
 * example, then expects the URL, windows and document focus unchanged, the
 * form unsubmitted, both calendars closed and the fields holding `values`.
 */
async function expectNoFormContextChange(
  page,
  openDateRangePicker,
  interact,
  values,
) {
  await observeWindowRequests(page);
  await openDateRangePicker("default", { form: 1 });
  await expectNoContextChange(page, interact);
  expect(await submissionCount(page), "Form submissions").toBe(0);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
  for (const picker of [start, end])
    expect(
      await page.locator(picker.input).inputValue(),
      `${picker.side} field value`,
    ).toBe(values[picker.side]);
}

describe("default variant in the consumer form example", () => {
  test("[DR-K06] Focusing each field keeps both calendars closed and preserves page context", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDateRangePicker,
      async () => {
        for (const picker of [start, end]) {
          await tabTo(page, picker.input);
          expect(
            await page.locator(openCalendar).count(),
            `Open calendar count on the ${picker.side} field`,
          ).toBe(0);
        }
      },
      { start: "", end: "" },
    );
  });

  test("[DR-K06] Typing both dates preserves page context", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDateRangePicker,
      async () => {
        await typeDate(page, start, "06/16/2026");
        await typeDate(page, end, "06/19/2026");
      },
      { start: "06/16/2026", end: "06/19/2026" },
    );
  });

  test("[DR-K06] Choosing a start date keeps focus in the start field and the end calendar closed", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDateRangePicker,
      async () => {
        await openCalendarByKeyboard(page, start);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, start.input);
      },
      { start: "06/16/2026", end: "" },
    );
  });

  test("[DR-K06] Choosing an end date after a start date preserves page context", async ({
    page,
    openDateRangePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDateRangePicker,
      async () => {
        await typeDate(page, start, "06/16/2026");
        await openCalendarByKeyboard(page, end);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, end.input);
      },
      { start: "06/16/2026", end: "06/17/2026" },
    );
  });
});

/**
 * Scenario: a focus handler on the end field opens a window and closes it
 * again, then Tab moves into the end field.
 * Expected: the context check counts one window request.
 */
describe(
  "default variant with a window-opening focus handler",
  { tags: ["control"] },
  () => {
    test("[DR-K06] A window opened and closed on focus fails the context check", async ({
      page,
      openDateRangePicker,
    }) => {
      await observeWindowRequests(page);
      await openDateRangePicker("default");
      await openTransientWindowOn(page.locator(end.input), "focus");
      await tabTo(page, end.input);
      expect(await windowRequests(page), "Window requests").toBe(1);
    });
  },
);

/**
 * Scenario: in the consumer form example, a change handler on the start
 * field submits the form, then a start date is chosen from the calendar with
 * the keyboard.
 * Expected: the context check counts one form submission.
 */
describe(
  "default variant in the consumer form example with a submitting handler",
  { tags: ["control"] },
  () => {
    test("[DR-K06] A form submission on choosing a start date fails the context check", async ({
      page,
      openDateRangePicker,
    }) => {
      await openDateRangePicker("default", { form: 1 });
      await page
        .locator(start.input)
        .evaluate((element) =>
          element.addEventListener("change", () =>
            element.form.requestSubmit(),
          ),
        );
      await openCalendarByKeyboard(page, start);
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, start.input);
      expect(await submissionCount(page), "Form submissions").toBe(1);
    });
  },
);
