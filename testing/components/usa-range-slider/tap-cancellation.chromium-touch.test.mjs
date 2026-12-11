import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import { cdpTouch, recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";
import {
  eightyPercent,
  middleOf,
  trackAndThumb,
  trackPoint,
} from "#components/usa-range-slider/paint.mjs";
import {
  initialValue,
  recordChanges,
  recordedChanges,
  settledState,
  sliderId,
  sliderLocator,
  sliderState,
} from "#components/usa-range-slider/slider.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * A trusted touch that slides the thumb to 80% of the track and back to its
 * starting point before release commits nothing. With `pressOn: "thumb"` the
 * finger lands on the thumb; with `pressOn: "track"` it lands at 80% of the
 * track and the thumb jumps there. While the finger is down the thumb has
 * moved, the slider fires no change event and USWDS keeps the value text and
 * readout, and after release the value, value text and readout are the
 * initial ones.
 */
async function expectTouchSlideBackCommitsNothing(
  page,
  { pressOn = "thumb" } = {},
) {
  await sliderLocator(page).scrollIntoViewIfNeeded();
  const { thumb } = await trackAndThumb(page);
  const start = middleOf(thumb);
  const far = await trackPoint(page, eightyPercent);
  // A touch on the track starts where the thumb jumps to, so the finger
  // only slides back. CDP sends no touchmove for an unchanged point.
  const moves = pressOn === "track" ? [start] : [far, start];
  await recordChanges(page);
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    describe: "id",
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", pressOn === "track" ? far : start);
  if (pressOn === "thumb") await touch("touchMove", far);
  await expect.poll(() => touches.count()).toBe(moves.length);
  expect(await sliderState(page)).toEqual({
    ...settledState(initialValue),
    value: "80",
  });
  expect(await recordedChanges(page)).toEqual([]);
  await touch("touchMove", start);
  await touch("touchEnd");
  const moved = { trusted: true, count: 1, target: sliderId };
  await expect
    .poll(async () => (await touches.events()).map(({ type }) => type))
    .toEqual(["touchstart", ...moves.map(() => "touchmove"), "touchend"]);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", ...moved },
    ...moves.map(() => ({ type: "touchmove", ...moved })),
    { type: "touchend", trusted: true, count: 0, target: sliderId },
  ]);
  await nextFrames(page);
  expect(await sliderState(page)).toEqual(settledState(initialValue));
  expect(await recordedChanges(page)).toEqual([]);
}

describe("default variant", () => {
  test("[RS-T01] A touch that slides the thumb away and back before release commits nothing", async () => {
    await withDevicePage("default", expectTouchSlideBackCommitsNothing);
  });

  /**
   * A touch on the track moves the thumb to the finger at once. Sliding back
   * to the starting value before release is how a person undoes that touch.
   */
  test("[RS-T01] A touch on the track that slides back to the starting value before release commits nothing", async () => {
    await withDevicePage("default", (page) =>
      expectTouchSlideBackCommitsNothing(page, { pressOn: "track" }),
    );
  });

  /**
   * Scenario: on an emulated phone, the slider fires a change event on every
   * input event, so a slide commits each value it passes.
   * Expected: the touch cancellation check rejects the change fired while the
   * finger is down.
   */
  test(
    "[RS-T01] A slider that commits while sliding fails the touch cancellation check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await sliderLocator(page).evaluate((element) =>
          element.addEventListener("input", () =>
            element.dispatchEvent(new Event("change", { bubbles: true })),
          ),
        );
        await expect(expectTouchSlideBackCommitsNothing(page)).rejects.toThrow(
          /to deeply equal/,
        );
      });
    },
  );
});
