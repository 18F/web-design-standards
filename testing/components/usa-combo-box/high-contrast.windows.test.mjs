import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-combo-box/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  expectBorderContrast,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { expectIconPaint } from "#components/usa-combo-box/paint.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "combo-box",
  startFixtureServer,
});

/**
 * Keyboard-opens and chooses from the combo box, checking the input border,
 * both icons and the focus paint of the input and option.
 */
async function expectWidgetPainted(page) {
  const input = page.locator(".usa-combo-box__input");
  const toggle = page.locator(".usa-combo-box__toggle-list");
  const clear = page.locator(".usa-combo-box__clear-input");
  await expectBorderContrast(input);
  await expectIconPaint(page, toggle);
  await page.locator("#before-combo-box").focus();
  await page.keyboard.press("Tab");
  await expectFocusRingPainted(page, input);
  await page.keyboard.press("ArrowDown");
  const option = page.locator(".usa-combo-box__list-option--focused");
  expect(await isFocused(option)).toBe(true);
  await expectFocusRingPainted(page, option);
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).not.toBe("");
  await expectIconPaint(page, clear);
}

/**
 * Chooses an option by keyboard, then Tabs to the clear button. Its focus ring
 * is painted, and Enter clears the input.
 */
async function expectClearFocusPainted(page) {
  const input = page.locator(".usa-combo-box__input");
  const clear = page.locator(".usa-combo-box__clear-input");
  await page.locator("#before-combo-box").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).not.toBe("");
  await page.keyboard.press("Tab");
  expect(await isFocused(clear)).toBe(true);
  await expectFocusRingPainted(page, clear);
  await page.keyboard.press("Enter");
  expect(await input.inputValue()).toBe("");
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, then keyboard-open the default combo box and choose an option.
   * Expected: OS and browser palettes agree, the input border and both icons
   * are painted, and the input and focused option show a focus ring.
   */
  test("[CX-W01] The input border, icons and input and option focus stay painted", async () => {
    await withVariantInPalette("light", "default", expectWidgetPainted);
  });

  /**
   * Scenario: with the installed light contrast palette, Tab into the default
   * combo box, choose the first option with ArrowDown and Enter, then Tab to
   * the clear button and press Enter.
   * Expected: the clear button takes focus with its focus ring painted on all
   * four sides, and Enter empties the input.
   */
  test(
    "[CX-W01] Keyboard focus on the clear button stays painted",
    { tags: ["CX-CLEAR-FOCUS-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette("light", "default", expectClearFocusPainted);
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, then keyboard-open the default combo box and choose an option.
   * Expected: OS and browser palettes agree, the input border and both icons
   * are painted, and the input and focused option show a focus ring.
   */
  test("[CX-W01] The input border, icons and input and option focus stay painted", async () => {
    await withVariantInPalette("dark", "default", expectWidgetPainted);
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab into the default
   * combo box, choose the first option with ArrowDown and Enter, then Tab to
   * the clear button and press Enter.
   * Expected: the clear button takes focus with its focus ring painted on all
   * four sides, and Enter empties the input.
   */
  test(
    "[CX-W01] Keyboard focus on the clear button stays painted",
    { tags: ["CX-CLEAR-FOCUS-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette("dark", "default", expectClearFocusPainted);
    },
  );
});
