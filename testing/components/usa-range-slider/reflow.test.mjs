import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectTextAndSliderFit } from "#components/usa-range-slider/fit.mjs";
import {
  maximum,
  settledState,
  sliderState,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

/** Sets the widest value, whose painted readout has three digits. */
async function showMaximum(page) {
  await tabToSlider(page);
  await page.keyboard.press("End");
  expect(await sliderState(page)).toEqual(settledState(maximum));
}

describe("default variant", () => {
  test("[RS-R01] Text and the slider fit at 320px", async ({
    page,
    openRangeSlider,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRangeSlider();
    await expectTextAndSliderFit(page);
  });

  /**
   * The widest value, 100, spills out of the painted value's 5% box into the
   * page gutter, so the check needs it to stay visible and unobscured.
   */
  test("[RS-R01] Text and the slider fit at 320px at the maximum value", async ({
    page,
    openRangeSlider,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openRangeSlider();
    await showMaximum(page);
    await expectTextAndSliderFit(page);
  });

  /**
   * Scenario: the hint is held to 4px tall with hidden overflow at 320px.
   * Expected: the fit check rejects the clipped hint.
   */
  test(
    "[RS-R01] A clipped hint at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await page.setViewportSize(narrowViewport);
      await openRangeSlider();
      await page.addStyleTag({
        content: ".usa-hint { display: block; height: 4px; overflow: hidden; }",
      });
      await expect(expectTextAndSliderFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  /**
   * Scenario: the painted value is pulled 30px left, onto the slider.
   * Expected: the fit check rejects the painted value that overlaps the
   * slider.
   */
  test(
    "[RS-R01] A painted value drawn over the slider fails the fit check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await page.setViewportSize(narrowViewport);
      await openRangeSlider();
      await page.addStyleTag({
        content: ".usa-range__value { margin-left: -30px !important; }",
      });
      await expect(expectTextAndSliderFit(page)).rejects.toThrow(
        /The painted value 20 .* overlaps the slider and its focus ring/,
      );
    },
  );

  /**
   * Scenario: the slider is given a fixed 400px width at 320px. The body's
   * `overflow-x: hidden` cuts it off at the right edge instead of letting the
   * page scroll to it.
   * Expected: the fit check rejects the slider that ends outside the
   * viewport.
   */
  test(
    "[RS-R01] A fixed-width slider at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await page.setViewportSize(narrowViewport);
      await openRangeSlider();
      await page.addStyleTag({
        content:
          ".usa-range { width: 400px !important; max-width: none !important; flex-shrink: 0; }",
      });
      await expect(expectTextAndSliderFit(page)).rejects.toThrow(
        /ends outside the viewport/,
      );
    },
  );

  test("[RS-R02] Text spacing keeps text and the slider fully visible", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTextAndSliderFit(page);
  });

  test("[RS-R02] Text spacing keeps text and the slider fully visible at the maximum value", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await page.addStyleTag({ content: textSpacingCss() });
    await showMaximum(page);
    await expectTextAndSliderFit(page);
  });

  /**
   * Scenario: with text spacing applied, the label is held to 10px tall with
   * hidden overflow.
   * Expected: the text spacing check rejects the clipped label.
   */
  test(
    "[RS-R02] A fixed-height label fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          "main .usa-label { height: 10px !important; overflow: hidden !important; }",
      });
      await expect(expectTextAndSliderFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );
});
