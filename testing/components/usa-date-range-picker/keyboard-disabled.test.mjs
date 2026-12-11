import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectFocusMatches } from "#support/focus.mjs";
import { submitWithKeyboard } from "#support/forms.mjs";
import { clickCenterInViewport } from "#support/pointer.mjs";
import { openCalendar } from "#components/usa-date-picker/calendar.mjs";
import { states } from "#components/usa-date-picker/disabled.mjs";
import { end, start } from "#components/usa-date-range-picker/range.mjs";

/** Both fields and toggles carry `state`, and both calendars are closed. */
async function expectState(page, state) {
  const expected = states[state];
  for (const picker of [start, end]) {
    for (const selector of [picker.input, picker.toggle]) {
      const control = page.locator(selector);
      expect(await control.count(), `${selector} count`).toBe(1);
      expect(
        await control.evaluate((element) => element.disabled),
        `${selector} disabled`,
      ).toBe(expected.disabled);
      expect(
        await control.getAttribute("aria-disabled"),
        `${selector} aria-disabled`,
      ).toBe(expected.aria);
    }
    expect(
      (await page.locator(picker.input).getAttribute("readonly")) !== null,
      `${picker.side} field read-only`,
    ).toBe(expected.readonly);
  }
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
}

describe("disabled variant in the consumer form example", () => {
  test("[DR-K05] Tab skips both fields and toggles, clicks open nothing and submission omits both dates", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("disabled", { form: 1 });
    await expectState(page, "disabled");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#before-date-range-picker");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#submit-form");
    await submitWithKeyboard(page, [], { submit: "#submit-form" });
    for (const picker of [start, end]) {
      await clickCenterInViewport(page, picker.toggle);
      expect(
        await page.locator(openCalendar).count(),
        `Open calendar count after clicking the ${picker.side} toggle`,
      ).toBe(0);
    }
  });
});

describe("aria-disabled variant in the consumer form example", () => {
  test("[DR-K05] Both fields and toggles stay focusable but inert and submission sends both empty dates", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("aria-disabled", { form: 1 });
    await expectState(page, "aria-disabled");
    await page.keyboard.press("Tab");
    await expectFocusMatches(page, "#before-date-range-picker");
    for (const picker of [start, end]) {
      await page.keyboard.press("Tab");
      await expectFocusMatches(page, picker.input);
      await page.keyboard.type("04/07/1995");
      expect(
        await page.locator(picker.input).inputValue(),
        `${picker.side} field value`,
      ).toBe("");
      await page.keyboard.press("Tab");
      await expectFocusMatches(page, picker.toggle);
      await page.keyboard.press("Space");
      expect(
        await page.locator(openCalendar).count(),
        `Open calendar count after Space on the ${picker.side} toggle`,
      ).toBe(0);
      await clickCenterInViewport(page, picker.toggle);
      expect(
        await page.locator(openCalendar).count(),
        `Open calendar count after clicking the ${picker.side} toggle`,
      ).toBe(0);
    }
    await submitWithKeyboard(
      page,
      [
        ["event-date-start", ""],
        ["event-date-end", ""],
      ],
      { submit: "#submit-form" },
    );
  });
});
