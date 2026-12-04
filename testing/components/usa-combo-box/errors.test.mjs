import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  chooseByKeyboard,
  enterCombo,
  expectCommitted,
  input,
  select,
} from "#components/usa-combo-box/assertions.mjs";

const text = async (page, selector) =>
  (await page.locator(selector).innerText()).trim();
const press = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();

describe("consumer validation example", () => {
  /**
   * Scenario: open the consumer validation example, whose select is required
   * and described by the hint "Choose one fruit from the available options."
   * before enhancement.
   * Expected: the hint stays visible, the generated input is required, and
   * both the select and the input keep aria-describedby="combo-hint".
   */
  test(
    "[CX-E01] The required state and the hint survive enhancement",
    { tags: ["CX-HINT-RELATION-MISSING"] },
    async ({ page, openComboBox }) => {
      await openComboBox("validation");
      expect(await page.locator("#combo-hint").isVisible()).toBe(true);
      expect(await text(page, "#combo-hint")).toBe(
        "Choose one fruit from the available options.",
      );
      expect(await select(page).getAttribute("aria-describedby")).toBe(
        "combo-hint",
      );
      expect(await input(page).getAttribute("required")).not.toBeNull();
      expect(await input(page).getAttribute("aria-describedby")).toBe(
        "combo-hint",
      );
    },
  );

  test("[CX-E02] An empty submission identifies the error and returns focus to the input", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("validation");
    await expectCommitted(page, "", "");
    await press(page, "Continue");
    expect(await page.locator("#combo-error").isVisible()).toBe(true);
    expect(await text(page, "#combo-error")).toBe(
      "Select a fruit from the list before continuing.",
    );
    expect(await input(page).getAttribute("aria-invalid")).toBe("true");
    expect(
      (await input(page).getAttribute("aria-describedby")).split(/\s+/),
    ).toContain("combo-error");
    expect(await text(page, "#combo-success")).toBe("");
    expect(await isFocused(input(page))).toBe(true);
  });

  test("[CX-E03] Choosing a fruit by keyboard clears the error and permits submission", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("validation");
    await press(page, "Continue");
    expect(await page.locator("#combo-error").isVisible()).toBe(true);
    expect(await isFocused(input(page))).toBe(true);
    await chooseByKeyboard(page, "blackb");
    await expectCommitted(page, "blackberry", "Blackberry");
    expect(await page.locator("#combo-error").isVisible()).toBe(false);
    expect(await input(page).getAttribute("aria-invalid")).toBeNull();
    await press(page, "Continue");
    expect(await text(page, "#combo-success")).toBe("Selection accepted.");
    expect(await page.locator("#combo-error").isVisible()).toBe(false);
  });
});

describe("consumer transaction example", () => {
  test("[CX-E04] The purchase review lets the user change the choice before confirmation", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("transaction");
    await enterCombo(page);
    await chooseByKeyboard(page, "apple");
    await expectCommitted(page, "apple", "Apple");
    await press(page, "Review purchase");
    expect(await page.locator("#purchase-options").isVisible()).toBe(false);
    expect(await page.locator("#purchase-review").isVisible()).toBe(true);
    expect(await text(page, "#purchase-summary")).toBe("Apple. Total: $10.");
    expect(await text(page, "#purchase-receipt")).toBe("");
    await press(page, "Change selection");
    expect(await page.locator("#purchase-options").isVisible()).toBe(true);
    expect(await page.locator("#purchase-review").isVisible()).toBe(false);
    expect(await isFocused(input(page))).toBe(true);
    await chooseByKeyboard(page, "blackb");
    await expectCommitted(page, "blackberry", "Blackberry");
    await press(page, "Review purchase");
    expect(await text(page, "#purchase-summary")).toBe(
      "Blackberry. Total: $10.",
    );
    expect(await text(page, "#purchase-receipt")).toBe("");
    await press(page, "Confirm purchase");
    expect(await text(page, "#purchase-receipt")).toBe(
      "Purchase confirmed. Blackberry. Total: $10.",
    );
    expect(await page.locator("#purchase-review").isVisible()).toBe(false);
  });
});
