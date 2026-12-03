import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  expectCommitted,
  input,
} from "#components/usa-combo-box/assertions.mjs";
import {
  chooseTime,
  enterTimePicker,
  timePickerHint,
} from "#components/usa-time-picker/assertions.mjs";

const text = async (page, selector) =>
  (await page.locator(selector).innerText()).trim();
const press = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();
const descriptionIds = async (page) =>
  ((await input(page).getAttribute("aria-describedby")) ?? "").split(/\s+/);

async function expectHintRelated(page) {
  expect(await page.locator("#appointment-time-hint").isVisible()).toBe(true);
  expect(await text(page, "#appointment-time-hint")).toBe(timePickerHint);
  expect(
    await descriptionIds(page),
    "Input must be described by the hint",
  ).toContain("appointment-time-hint");
}

describe("default variant", () => {
  /**
   * Scenario: open the default time picker, whose template input carries
   * aria-describedby="appointment-time-label appointment-time-hint".
   * Expected: the hint stays visible and the generated input is still
   * described by it.
   */
  test(
    "[TP-E01] The hint stays tied to the input after enhancement",
    { tags: ["TP-HINT-RELATION-MISSING", "CX-HINT-RELATION-MISSING"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default");
      await expectHintRelated(page);
    },
  );
});

describe("consumer validation example", () => {
  /**
   * Scenario: open the consumer validation example, whose template input is
   * required and described by the hint before enhancement.
   * Expected: the generated input is required and still described by the
   * visible hint.
   */
  test(
    "[TP-E01] The required state and the hint survive enhancement",
    { tags: ["TP-HINT-RELATION-MISSING", "CX-HINT-RELATION-MISSING"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("validation");
      expect(await input(page).getAttribute("required")).not.toBeNull();
      await expectHintRelated(page);
    },
  );

  test("[TP-E02] An empty submission identifies the error and returns focus to the input", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("validation");
    await expectCommitted(page, "", "");
    await press(page, "Continue");
    expect(await page.locator("#appointment-time-error").isVisible()).toBe(
      true,
    );
    expect(await text(page, "#appointment-time-error")).toBe(
      "Select an appointment time from the list before continuing.",
    );
    expect(await input(page).getAttribute("aria-invalid")).toBe("true");
    expect(await descriptionIds(page)).toContain("appointment-time-error");
    expect(await text(page, "#time-success")).toBe("");
    expect(await isFocused(input(page))).toBe(true);
  });

  test("[TP-E03] Choosing a time by keyboard clears the error and permits submission", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("validation");
    await press(page, "Continue");
    expect(await page.locator("#appointment-time-error").isVisible()).toBe(
      true,
    );
    expect(await isFocused(input(page))).toBe(true);
    // The open list covers the Continue button, and hovering an option
    // highlights it, so the pointer leaves before the keyboard takes over.
    await page.mouse.move(0, 0);
    await chooseTime(page, "10:30a", "10:30am");
    await expectCommitted(page, "10:30", "10:30am");
    expect(await page.locator("#appointment-time-error").isVisible()).toBe(
      false,
    );
    expect(await input(page).getAttribute("aria-invalid")).toBeNull();
    expect(await descriptionIds(page)).not.toContain("appointment-time-error");
    await press(page, "Continue");
    expect(await text(page, "#time-success")).toBe("Time accepted.");
    expect(await page.locator("#appointment-time-error").isVisible()).toBe(
      false,
    );
  });
});

describe("consumer booking example", () => {
  test("[TP-E04] The booking review lets the user change the time before confirmation", async ({
    page,
    openTimePicker,
  }) => {
    await openTimePicker("booking");
    await enterTimePicker(page);
    await chooseTime(page, "9a", "9:00am");
    await expectCommitted(page, "09:00", "9:00am");
    await press(page, "Review appointment");
    expect(await page.locator("#booking-options").isVisible()).toBe(false);
    expect(await page.locator("#booking-review").isVisible()).toBe(true);
    expect(await text(page, "#booking-summary")).toBe("Appointment at 9:00am.");
    expect(await text(page, "#booking-receipt")).toBe("");
    await press(page, "Change time");
    expect(await page.locator("#booking-options").isVisible()).toBe(true);
    expect(await page.locator("#booking-review").isVisible()).toBe(false);
    expect(await isFocused(input(page))).toBe(true);
    await chooseTime(page, "3:30p", "3:30pm");
    await expectCommitted(page, "15:30", "3:30pm");
    await press(page, "Review appointment");
    expect(await text(page, "#booking-summary")).toBe("Appointment at 3:30pm.");
    expect(await text(page, "#booking-receipt")).toBe("");
    await press(page, "Confirm appointment");
    expect(await text(page, "#booking-receipt")).toBe(
      "Appointment confirmed. Appointment at 3:30pm.",
    );
    expect(await page.locator("#booking-review").isVisible()).toBe(false);
  });
});
