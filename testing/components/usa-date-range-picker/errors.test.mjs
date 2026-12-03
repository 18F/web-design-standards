import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectFocusMatches, tabTo, tabToward } from "#support/focus.mjs";
import { end, start } from "#components/usa-date-range-picker/range.mjs";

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

/** Tabs into the field of `picker` and replaces its text with `text`. */
async function typeInto(page, picker, text) {
  await tabToward(page, picker.input);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
}

/** Tabs to the submit button and presses Enter. */
async function submit(page) {
  await tabTo(page, "#submit-form");
  await page.keyboard.press("Enter");
}

/**
 * The form sent nothing, only the field of `picker` fired invalid and holds
 * the date picker's message, focus is back in that field and its format hint
 * still describes it.
 */
async function expectBlocked(page, picker) {
  expect(
    await page.evaluate(() => window.submissions),
    "Blocked submissions",
  ).toEqual([]);
  expect(
    await page.evaluate(() => window.invalidEvents),
    "Invalid events",
  ).toEqual([`event-date-${picker.side}`]);
  const field = page.locator(picker.input);
  expect(
    await field.evaluate((element) => element.validity.valid),
    `The ${picker.side} field must be invalid`,
  ).toBe(false);
  expect(
    await field.evaluate((element) => element.validationMessage),
    "Validation message",
  ).toBe(validationMessage);
  await expectFocusMatches(page, picker.input);
  expect(await field.getAttribute("aria-describedby"), "Field hint").toBe(
    `event-date-${picker.side}-hint`,
  );
  expect(
    (await page.locator(picker.hint).innerText()).trim(),
    "Hint text",
  ).toBe("mm/dd/yyyy");
}

/**
 * Retyping the field of `picker` as `text` clears its error and the form
 * sends `submitted`.
 */
async function expectCorrected(page, picker, text, submitted) {
  await typeInto(page, picker, text);
  await submit(page);
  expect(
    await page
      .locator(picker.input)
      .evaluate((element) => element.validity.valid),
    `The corrected ${picker.side} field must be valid`,
  ).toBe(true);
  expect(await page.evaluate(() => window.submissions), "Submissions").toEqual([
    submitted,
  ]);
}

/**
 * The validation message and every description of the field of `picker`,
 * joined, which an error suggestion must appear in.
 */
const errorText = (page, picker) =>
  page
    .locator(picker.input)
    .evaluate((element) =>
      [
        element.validationMessage,
        ...(element.getAttribute("aria-describedby") ?? "")
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? ""),
      ].join(" "),
    );

describe("default variant in the consumer form example", () => {
  test("[DR-E01] An end date before the start date blocks submission with a text message and the hint stays", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default", { form: 1 });
    await recordInvalidEvents(page);
    await typeInto(page, start, "06/20/2026");
    await typeInto(page, end, "06/10/2026");
    await submit(page);
    await expectBlocked(page, end);
    await expectCorrected(page, end, "06/25/2026", [
      ["event-date-start", "06/20/2026"],
      ["event-date-end", "06/25/2026"],
    ]);
  });

  test("[DR-E01] A start date after the end date blocks submission with a text message and the hint stays", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default", { form: 1 });
    await recordInvalidEvents(page);
    await typeInto(page, end, "06/10/2026");
    await typeInto(page, start, "06/20/2026");
    await submit(page);
    await expectBlocked(page, start);
    await expectCorrected(page, start, "06/05/2026", [
      ["event-date-start", "06/05/2026"],
      ["event-date-end", "06/10/2026"],
    ]);
  });

  test("[DR-E01] An impossible end date blocks submission with a text message and the hint stays", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default", { form: 1 });
    await recordInvalidEvents(page);
    await typeInto(page, end, "13/45/2026");
    await submit(page);
    await expectBlocked(page, end);
    await expectCorrected(page, end, "06/25/2026", [
      ["event-date-start", ""],
      ["event-date-end", "06/25/2026"],
    ]);
  });

  /**
   * Scenario: in the consumer form example, type a start date of 06/20/2026,
   * then an end date of 06/10/2026, and submit with the keyboard.
   * Expected: the end field's validation message or description names the
   * earliest allowed end date, 06/20/2026, so the user knows how to fix it.
   */
  test(
    "[DR-E02] The end-before-start error names the start date",
    { tags: ["DP-RANGE-SUGGESTION-MISSING"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default", { form: 1 });
      await recordInvalidEvents(page);
      await typeInto(page, start, "06/20/2026");
      await typeInto(page, end, "06/10/2026");
      await submit(page);
      expect(
        await page.evaluate(() => window.invalidEvents),
        "Invalid events",
      ).toEqual(["event-date-end"]);
      expect(
        await errorText(page, end),
        "Error and description text",
      ).toContain("06/20/2026");
    },
  );
});

describe("restricted-date variant in the consumer form example", () => {
  test("[DR-E01] A start date outside the allowed range blocks submission with a text message", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("restricted-date", { form: 1 });
    await recordInvalidEvents(page);
    await typeInto(page, start, "03/20/1995");
    await submit(page);
    await expectBlocked(page, start);
    await expectCorrected(page, start, "03/10/1995", [
      ["event-date-start", "03/10/1995"],
      ["event-date-end", ""],
    ]);
  });

  /**
   * Scenario: in the consumer form example, type 03/20/1995 into the start
   * field of a range limited to March 6 through 15, 1995 and submit with the
   * keyboard.
   * Expected: the validation message or the field's description names the
   * first and last allowed dates, 03/06/1995 and 03/15/1995.
   */
  test(
    "[DR-E02] The out-of-range error names the allowed dates",
    { tags: ["DP-RANGE-SUGGESTION-MISSING"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("restricted-date", { form: 1 });
      await recordInvalidEvents(page);
      await typeInto(page, start, "03/20/1995");
      await submit(page);
      expect(
        await page.evaluate(() => window.invalidEvents),
        "Invalid events",
      ).toEqual(["event-date-start"]);
      const message = await errorText(page, start);
      expect(message, "Error and description text").toContain("03/06/1995");
      expect(message, "Error and description text").toContain("03/15/1995");
    },
  );
});
