import { describe } from "vitest";
import { test, expect } from "#components/usa-time-picker/browser.mjs";
import {
  clear,
  input,
  labelFor,
  toggle,
} from "#components/usa-combo-box/assertions.mjs";
import {
  timePickerHint,
  timePickerLabel,
} from "#components/usa-time-picker/assertions.mjs";

async function expectShippedCopy(page) {
  expect((await (await labelFor(page)).innerText()).trim()).toBe(
    timePickerLabel,
  );
  expect(
    (await page.locator("#appointment-time-hint").innerText()).trim(),
  ).toBe(timePickerHint);
  expect(await clear(page).getAttribute("aria-label")).toBe(
    "Clear the select contents",
  );
  expect(await toggle(page).getAttribute("aria-label")).toBe(
    "Toggle the dropdown list",
  );
}

describe("default variant", () => {
  test(
    "[TP-C01] Shipped label, hint and button names identify the time and actions",
    { tags: ["reviewed-copy"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default");
      await expectShippedCopy(page);
      expect(await input(page).inputValue()).toBe("");
    },
  );
});

describe("default value variant", () => {
  test(
    "[TP-C01] Shipped label, hint, preset time and button names identify the time and actions",
    { tags: ["reviewed-copy"] },
    async ({ page, openTimePicker }) => {
      await openTimePicker("default-value");
      await expectShippedCopy(page);
      expect(await input(page).inputValue()).toBe("1:00pm");
    },
  );
});
