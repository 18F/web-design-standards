import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import {
  clear,
  input,
  select,
  toggle,
} from "#components/usa-combo-box/assertions.mjs";

async function expectShippedCopy(page, placeholder) {
  expect((await page.locator('label[for="fruit"]').innerText()).trim()).toBe(
    "Select a fruit",
  );
  expect(await select(page).locator("option").first().innerText()).toBe(
    "Select a fruit",
  );
  expect(await input(page).getAttribute("placeholder")).toBe(placeholder);
  expect(await clear(page).getAttribute("aria-label")).toBe(
    "Clear the select contents",
  );
  expect(await toggle(page).getAttribute("aria-label")).toBe(
    "Toggle the dropdown list",
  );
}

describe("default variant", () => {
  test(
    "[CX-C01] Shipped label and button names identify the fruit and actions",
    { tags: ["reviewed-copy"] },
    async ({ page, openComboBox }) => {
      await openComboBox("default");
      await expectShippedCopy(page, null);
    },
  );
});

describe("placeholder configuration", () => {
  test(
    "[CX-C01] Shipped label, placeholder and button names identify the fruit and actions",
    { tags: ["reviewed-copy"] },
    async ({ page, openComboBox }) => {
      await openComboBox("placeholder");
      await expectShippedCopy(page, "Search fruits");
    },
  );
});
