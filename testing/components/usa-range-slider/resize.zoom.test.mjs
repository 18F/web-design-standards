import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectTextAndSliderFit } from "#components/usa-range-slider/fit.mjs";
import {
  maximum,
  settledState,
  sliderState,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";
import {
  expectActualZoom,
  openZoomedRangeSlider,
} from "#components/usa-range-slider/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens the default example in a fresh browser profile at `factor` actual tab
 * zoom, runs `check` with zoom confirmed before and after, and closes the
 * profile. A failure names the zoom it happened at.
 */
async function withZoomedRangeSlider(factor, check) {
  const zoomed = await openZoomedRangeSlider(server.url, {
    variant: "default",
    factor,
  });
  try {
    await expectActualZoom(zoomed, factor);
    await check(zoomed.page);
    await expectActualZoom(zoomed, factor);
  } catch (error) {
    error.message = `At ${factor * 100}% zoom: ${error.message}`;
    throw error;
  } finally {
    await zoomed.close();
  }
}

/** Runs `withZoomedRangeSlider` at each factor in turn. */
async function forEachZoom(factors, check) {
  for (const factor of factors) await withZoomedRangeSlider(factor, check);
}

/**
 * Expects the label, hint, slider and painted value to fit, then Tabs to the
 * slider and presses End, expecting the widest value 100 to fit too.
 */
async function expectKeyboardValueKeepsTextFit(page) {
  await expectTextAndSliderFit(page);
  await tabToSlider(page);
  await page.keyboard.press("End");
  expect(await sliderState(page)).toEqual(settledState(maximum));
  await expectTextAndSliderFit(page);
}

describe("default variant", () => {
  test("[RS-Z01] Text and the slider fit and keys set the value from 125% to 200% zoom", async () => {
    await forEachZoom(resizeFactors, expectKeyboardValueKeepsTextFit);
  });

  /** At 400% the viewport is 320px wide, as in the reflow checks. */
  test("[RS-Z02] Text and the slider fit and keys set the value at 400% zoom", async () => {
    await forEachZoom([4], expectKeyboardValueKeepsTextFit);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail at browser zoom and prove the
   * fit check rejects it.
   * Scenario: at 200% zoom the viewport is 640px wide, and the slider is
   * fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the slider that ends outside the
   * viewport.
   */
  test(
    "[RS-Z01] A slider wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedRangeSlider(2, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-range { width: 700px !important; max-width: none !important; flex-shrink: 0; }",
        });
        await expect(expectTextAndSliderFit(page)).rejects.toThrow(
          /usa-range ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the hint is held to 6px tall with hidden overflow,
   * so it clips its own text.
   * Expected: the fit check rejects the clipped hint.
   */
  test(
    "[RS-Z02] A clipped hint at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedRangeSlider(4, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-hint { display: block; height: 6px; overflow: hidden; }",
        });
        await expect(expectTextAndSliderFit(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
