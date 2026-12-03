import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import {
  initialValue,
  maximum,
  sliderId,
  step,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

/**
 * Chromium's accessibility tree, which screen readers read, holds the slider
 * with its range, linked to the hint, and with `value` as its value. Chromium
 * reports the numeric value in its `valuetext` property rather than the
 * aria-valuetext string.
 */
async function expectTreeSlider(page, value) {
  expect(await axProperties(page, `#${sliderId}`)).toMatchObject({
    ignored: false,
    role: "slider",
    valuemin: 0,
    valuemax: maximum,
    valuetext: String(value),
    describedby: "range-hint",
  });
}

/** ArrowRight moves the value in the accessibility tree one step. */
async function expectTreeFollowsKeys(page) {
  await expectTreeSlider(page, initialValue);
  await tabToSlider(page);
  await page.keyboard.press("ArrowRight");
  await expectTreeSlider(page, initialValue + step);
}

describe("default variant", () => {
  test("[RS-S07] The accessibility tree exposes the slider's range and value, and the value after a key change", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectTreeFollowsKeys(page);
  });

  /**
   * Scenario: the slider is marked aria-hidden, so Chromium leaves it out of
   * the accessibility tree.
   * Expected: the tree exposure check rejects the ignored slider.
   */
  test(
    "[RS-S07] A slider hidden from the accessibility tree fails the tree exposure check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page
        .locator(`#${sliderId}`)
        .evaluate((element) => element.setAttribute("aria-hidden", "true"));
      await expect(expectTreeSlider(page, initialValue)).rejects.toThrow(
        /expected \{ ignored: true/,
      );
    },
  );
});
