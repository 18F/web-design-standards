import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  emptyIndexFor,
  expectCircularBoundary,
  expectFocusPaint,
  expectSelectedDotContrast,
  selectedAndEmpty,
} from "#components/usa-radio/paint.mjs";
import { enabledIndices, inputAt } from "#components/usa-radio/example.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "radio",
  startFixtureServer,
});

async function expectFirstOptionSelected(page) {
  expect(await inputAt(page, 0).isChecked()).toBe(true);
  expect(await inputAt(page, emptyIndexFor(0)).isChecked()).toBe(false);
}

/**
 * Selects each enabled radio by keyboard. Each radio gets its own unfocused and
 * focused comparison: Tab re-enters on the current selection and ArrowDown
 * advances it. State paint is then measured with focus moved away, so the
 * focus ring never counts as the radio boundary.
 */
async function expectEachOptionShowsFocusAndSelection(page) {
  for (const index of enabledIndices) {
    await page.locator("#before-radio").focus();
    await expectFocusPaint(page, index, async () => {
      await page.keyboard.press("Tab");
      if (index > 0) await page.keyboard.press("ArrowDown");
    });
    expect(
      await page
        .locator('input[type="radio"]')
        .evaluateAll((elements) => elements.map((element) => element.checked)),
    ).toEqual([0, 1, 2, 3].map((option) => option === index));

    await page.locator("#before-radio").focus();
    const { selected, empty } = await selectedAndEmpty(page, index);
    expectCircularBoundary(selected);
    expectCircularBoundary(empty);
    expectSelectedDotContrast(selected, empty);
  }
}

/** The first radio starts selected, then each shows focus and selection. */
async function expectSelectionAndFocusPainted(page) {
  await expectFirstOptionSelected(page);
  await expectEachOptionShowsFocusAndSelection(page);
}

describe("installed light palette", () => {
  describe("default variant", () => {
    test("[RB-W01] Circle, selected dot and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectSelectionAndFocusPainted,
      );
    });
  });
  describe("tile variant", () => {
    test("[RB-W01] Circle, selected dot and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "light",
        "tile",
        expectSelectionAndFocusPainted,
      );
    });
  });
});
describe("installed dark palette", () => {
  describe("default variant", () => {
    test("[RB-W01] Circle, selected dot and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectSelectionAndFocusPainted,
      );
    });
  });
  describe("tile variant", () => {
    test("[RB-W01] Circle, selected dot and keyboard focus stay visible", async () => {
      await withVariantInPalette(
        "dark",
        "tile",
        expectSelectionAndFocusPainted,
      );
    });
  });
});
