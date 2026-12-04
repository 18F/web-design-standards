import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-time-picker/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectBorderContrast,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { expectIconPaint } from "#components/usa-combo-box/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "time-picker",
  startFixtureServer,
});

/**
 * Keyboard-opens the time picker and chooses 12:00am, checking the input
 * border, both icons and the focus paint of the input and time.
 */
async function expectWidgetPainted(page) {
  const input = page.locator(".usa-combo-box__input");
  const toggle = page.locator(".usa-combo-box__toggle-list");
  const clear = page.locator(".usa-combo-box__clear-input");
  await expectBorderContrast(input);
  await expectIconPaint(page, toggle);
  await page.locator("#before-time-picker").focus();
  await page.keyboard.press("Tab");
  await expectFocusRingPainted(page, input);
  await page.keyboard.press("ArrowDown");
  const option = page.locator(".usa-combo-box__list-option--focused");
  expect(await isFocused(option)).toBe(true);
  expect(await option.innerText()).toBe("12:00am");
  await expectFocusRingPainted(page, option);
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).toBe("12:00am");
  await expectIconPaint(page, clear);
}

/**
 * Chooses 12:00am by keyboard, then Tabs to the clear button. Its focus ring
 * is painted, and Enter clears the input.
 */
async function expectClearFocusPainted(page) {
  const input = page.locator(".usa-combo-box__input");
  const clear = page.locator(".usa-combo-box__clear-input");
  await page.locator("#before-time-picker").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).toBe("12:00am");
  await page.keyboard.press("Tab");
  expect(await isFocused(clear)).toBe(true);
  await expectFocusRingPainted(page, clear);
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).toBe("");
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, then keyboard-open the default time picker and choose a time.
   * Expected: OS and browser palettes agree, the input border and both icons
   * are painted, and the input and focused time show a focus ring.
   */
  test("[TP-W01] The input border, icons and input and time focus stay painted", async () => {
    await withVariantInPalette("light", "default", expectWidgetPainted);
  });

  /**
   * Scenario: with the installed light contrast palette, Tab into the
   * default time picker, choose 12:00am with ArrowDown and Enter, then Tab
   * to the clear button and press Enter.
   * Expected: the clear button takes focus with its focus ring painted on all
   * four sides, and Enter empties the input.
   */
  test(
    "[TP-W01] Keyboard focus on the clear button stays painted",
    { tags: ["CX-CLEAR-FOCUS-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette("light", "default", expectClearFocusPainted);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, then keyboard-open the default time picker and choose a time.
   * Expected: OS and browser palettes agree, the input border and both icons
   * are painted, and the input and focused time show a focus ring.
   */
  test("[TP-W01] The input border, icons and input and time focus stay painted", async () => {
    await withVariantInPalette("dark", "default", expectWidgetPainted);
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab into the default
   * time picker, choose 12:00am with ArrowDown and Enter, then Tab to the
   * clear button and press Enter.
   * Expected: the clear button takes focus with its focus ring painted on all
   * four sides, and Enter empties the input.
   */
  test(
    "[TP-W01] Keyboard focus on the clear button stays painted",
    { tags: ["CX-CLEAR-FOCUS-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette("dark", "default", expectClearFocusPainted);
    },
  );
});
