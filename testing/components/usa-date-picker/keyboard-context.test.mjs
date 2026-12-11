import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import {
  focusedChoice,
  focusedDate,
  input,
  openByKeyboard,
  openCalendar,
  selectionButton,
} from "#components/usa-date-picker/calendar.mjs";

const submissionCount = (page) =>
  page.evaluate(() => window.submissions.length);

/**
 * Runs `interact` on the default date picker in the consumer form example,
 * then expects the URL, windows and document focus unchanged, the form
 * unsubmitted and the field holding `value`.
 */
async function expectNoFormContextChange(
  page,
  openDatePicker,
  interact,
  value,
) {
  await observeWindowRequests(page);
  await openDatePicker("default", { form: 1 });
  await expectNoContextChange(page, interact);
  expect(await submissionCount(page), "Form submissions").toBe(0);
  expect(await page.locator(input).inputValue(), "Field value").toBe(value);
}

describe("default variant in the consumer form example", () => {
  test("[DP-K07] Focusing the field keeps the calendar closed and preserves page context", async ({
    page,
    openDatePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDatePicker,
      async () => {
        await tabTo(page, input);
        expect(
          await page.locator(openCalendar).count(),
          "Open calendar count",
        ).toBe(0);
      },
      "",
    );
  });

  test("[DP-K07] Typing a date preserves page context", async ({
    page,
    openDatePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDatePicker,
      async () => {
        await tabTo(page, input);
        await page.keyboard.type("06/16/2026");
        await page.keyboard.press("Tab");
      },
      "06/16/2026",
    );
  });

  test("[DP-K07] Moving through months and views preserves page context", async ({
    page,
    openDatePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDatePicker,
      async () => {
        await openByKeyboard(page, "month");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, focusedDate);
        await page.keyboard.press("PageDown");
        await tabTo(page, selectionButton("year"), { key: "Shift+Tab" });
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, focusedChoice("year"));
        await page.keyboard.press("Escape");
        await expectFocusMatches(page, input);
      },
      "",
    );
  });

  test("[DP-K07] Choosing a date preserves page context", async ({
    page,
    openDatePicker,
  }) => {
    await expectNoFormContextChange(
      page,
      openDatePicker,
      async () => {
        await openByKeyboard(page);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, input);
      },
      "06/16/2026",
    );
  });
});

/**
 * Scenario: a focus handler on the default date picker field opens a window
 * and closes it again, then Tab moves into the field.
 * Expected: the context check counts one window request.
 */
describe(
  "default variant with a window-opening focus handler",
  { tags: ["control"] },
  () => {
    test("[DP-K07] A window opened and closed on focus fails the context check", async ({
      page,
      openDatePicker,
    }) => {
      await observeWindowRequests(page);
      await openDatePicker("default");
      await openTransientWindowOn(page.locator(input), "focus");
      await tabTo(page, input);
      expect(await windowRequests(page), "Window requests").toBe(1);
    });
  },
);

/**
 * Scenario: in the consumer form example, a change handler on the field
 * submits the form, then a date is chosen from the calendar with the
 * keyboard.
 * Expected: the context check counts one form submission.
 */
describe(
  "default variant in the consumer form example with a submitting handler",
  { tags: ["control"] },
  () => {
    test("[DP-K07] A form submission on choosing a date fails the context check", async ({
      page,
      openDatePicker,
    }) => {
      await openDatePicker("default", { form: 1 });
      await page
        .locator(input)
        .evaluate((element) =>
          element.addEventListener("change", () =>
            element.form.requestSubmit(),
          ),
        );
      await openByKeyboard(page);
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, input);
      expect(await submissionCount(page), "Form submissions").toBe(1);
    });
  },
);
