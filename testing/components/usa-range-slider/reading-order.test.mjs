import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  readoutLocator,
  sliderLocator,
} from "#components/usa-range-slider/slider.mjs";

const label = "Range slider";
const hint = "Move the slider to change the value";

/**
 * The accessibility tree reads the label, the hint, then the slider, and the
 * painted boxes follow the DOM: the label, then the hint below it, then the
 * slider below them with its painted value to its right.
 */
async function expectReadingOrderMatchesLayout(page) {
  await expectAriaOrder(page.locator("#range-slider-example"), [
    label,
    hint,
    `slider "${label}"`,
  ]);
  const boxes = [];
  for (const part of [
    page.locator(".usa-label"),
    page.locator(".usa-hint"),
    sliderLocator(page),
    readoutLocator(page),
  ])
    boxes.push(await part.boundingBox());
  expect(boxes).not.toContain(null);
  expectFlowOrder(boxes, { description: "Range slider parts" });
}

describe("default variant", () => {
  test("[RS-O01] Label, hint, slider and painted value are read in the order they are painted", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectReadingOrderMatchesLayout(page);
  });

  /**
   * Scenario: the slider's wrapper lays its children out right to left, so
   * the painted value comes before the slider it follows in the DOM.
   * Expected: the reading order check rejects the painted value.
   */
  test(
    "[RS-O01] A painted value shown before its slider fails the reading order check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({
        content: ".usa-range__wrapper { flex-direction: row-reverse; }",
      });
      await expect(expectReadingOrderMatchesLayout(page)).rejects.toThrow(
        "Range slider parts: item 4 is neither right of nor below item 3",
      );
    },
  );
});
