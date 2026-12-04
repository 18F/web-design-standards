import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { input } from "#components/usa-date-picker/calendar.mjs";

const validationMessage = "Please enter a valid date";

/** Records every invalid event, so a test can tell which control failed. */
const recordInvalidEvents = (page) =>
  page.evaluate(() => {
    window.invalidEvents = [];
    document.addEventListener(
      "invalid",
      (event) => window.invalidEvents.push(event.target.id),
      true,
    );
  });

/**
 * Tabs into the field, replaces its text with `text`, Tabs to the submit
 * button and presses Enter.
 */
async function submitTyped(page, text) {
  await tabTo(page, input);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
  await tabTo(page, "#submit-form");
  await page.keyboard.press("Enter");
}

/**
 * The form sent nothing, the field fired invalid and holds the date picker's
 * message, focus is back in the field and the format hint still describes it.
 */
async function expectBlocked(page) {
  expect(
    await page.evaluate(() => window.submissions),
    "Blocked submissions",
  ).toEqual([]);
  expect(
    await page.evaluate(() => window.invalidEvents),
    "Invalid events",
  ).toEqual(["appointment-date"]);
  const field = page.locator(input);
  expect(
    await field.evaluate((element) => element.validity.valid),
    "The field must be invalid",
  ).toBe(false);
  expect(
    await field.evaluate((element) => element.validationMessage),
    "Validation message",
  ).toBe(validationMessage);
  await expectFocusMatches(page, input);
  expect(await field.getAttribute("aria-describedby"), "Field hint").toBe(
    "appointment-date-hint",
  );
  expect(
    (await page.locator("#appointment-date-hint").innerText()).trim(),
    "Hint text",
  ).toBe("mm/dd/yyyy");
}

/** A corrected `text` clears the error and the form sends it. */
async function expectCorrected(page, text) {
  await submitTyped(page, text);
  expect(
    await page.locator(input).evaluate((element) => element.validity.valid),
    "The corrected field must be valid",
  ).toBe(true);
  expect(await page.evaluate(() => window.submissions), "Submissions").toEqual([
    [["appointment-date", text]],
  ]);
}

describe("default variant in the consumer form example", () => {
  test("[DP-E01] An impossible date blocks submission with a text message and the hint stays", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default", { form: 1 });
    await recordInvalidEvents(page);
    await submitTyped(page, "13/45/2026");
    await expectBlocked(page);
    await expectCorrected(page, "06/16/2026");
  });

  test("[DP-E01] A two-digit year blocks submission with a text message and the hint stays", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default", { form: 1 });
    await recordInvalidEvents(page);
    await submitTyped(page, "06/16/26");
    await expectBlocked(page);
  });
});

describe("restricted-date variant in the consumer form example", () => {
  test("[DP-E01] A date outside the allowed range blocks submission with a text message", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("restricted-date", { form: 1 });
    await recordInvalidEvents(page);
    await submitTyped(page, "03/20/1995");
    await expectBlocked(page);
    await expectCorrected(page, "03/10/1995");
  });

  /**
   * Scenario: in the consumer form example, type 03/20/1995 into a date
   * picker limited to March 6 through 15, 1995 and submit with the keyboard.
   * Expected: the validation message or the field's description names the
   * first and last allowed dates, 03/06/1995 and 03/15/1995, so the user
   * knows how to fix the date.
   */
  test(
    "[DP-E02] The out-of-range error names the allowed dates",
    { tags: ["DP-RANGE-SUGGESTION-MISSING"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("restricted-date", { form: 1 });
      await recordInvalidEvents(page);
      await submitTyped(page, "03/20/1995");
      expect(
        await page.evaluate(() => window.invalidEvents),
        "Invalid events",
      ).toEqual(["appointment-date"]);
      const message = await page
        .locator(input)
        .evaluate((element) =>
          [
            element.validationMessage,
            ...(element.getAttribute("aria-describedby") ?? "")
              .split(/\s+/)
              .map((id) => document.getElementById(id)?.textContent ?? ""),
          ].join(" "),
        );
      expect(message, "Error and description text").toContain("03/06/1995");
      expect(message, "Error and description text").toContain("03/15/1995");
    },
  );
});
