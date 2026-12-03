import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";
import { expectTextAndSliderFit } from "#components/usa-range-slider/fit.mjs";
import {
  eightyPercent,
  trackPoint,
} from "#components/usa-range-slider/paint.mjs";
import {
  recordChanges,
  recordedChanges,
  settledState,
  sliderId,
  sliderLocator,
  sliderState,
} from "#components/usa-range-slider/slider.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input.
 * This is device emulation, not physical hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * On an emulated phone, one tap on the track at 80% sets the value, value
 * text and readout to 80 and commits once. Label, hint, slider and readout
 * fit without horizontal scrolling in portrait and after rotating to
 * landscape, and the rotation keeps the value.
 */
async function expectTapSetsValueAndRotate(page) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  await expectTextAndSliderFit(page);
  await sliderLocator(page).scrollIntoViewIfNeeded();
  const point = await trackPoint(page, eightyPercent);
  await recordChanges(page);
  const touches = await recordTouches(page, { describe: "id" });
  await page.touchscreen.tap(point.x, point.y);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: sliderId },
  ]);
  await expect.poll(() => sliderState(page)).toEqual(settledState(80));
  expect(await recordedChanges(page)).toEqual(["80"]);
  await expectTextAndSliderFit(page);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectTextAndSliderFit(page);
  expect(await sliderState(page)).toEqual(settledState(80));
}

describe("default variant", () => {
  /**
   * Scenario: on an emulated phone, tap the track at 80%, then rotate to
   * landscape.
   * Expected: the value, value text and readout read 80 after one change
   * event, and the label, hint, slider and readout fit in both orientations.
   */
  test(
    "[RS-T02] A tap on the track sets the value, and the slider fits in portrait and landscape",
    { tags: ["RS-WEBKIT-TOUCH-CHANGE"] },
    async () => {
      await withDevicePage("default", expectTapSetsValueAndRotate);
    },
  );

  /**
   * Scenario: on an emulated phone, the hint is held to 4px tall with hidden
   * overflow.
   * Expected: the device fit check rejects the clipped hint.
   */
  test(
    "[RS-T02] A clipped hint fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content:
            ".usa-hint { display: block; height: 4px; overflow: hidden; }",
        });
        await expect(expectTapSetsValueAndRotate(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
