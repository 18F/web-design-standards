import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-select/fixture.mjs";
import {
  optionPoint,
  recordChanges,
  recordedChanges,
  selectId,
  selectLocator,
  selectState,
} from "#components/usa-select/select.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * A trusted touch press at `point` on the select, or on one of its options,
 * that slides off to the viewport's left edge before release leaves the choice as it was and fires
 * no change event, both while the finger is down and after release.
 */
async function expectTouchPressAndSlideOffChangesNothing(page, point) {
  const before = await selectState(page);
  await recordChanges(page);
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: "select",
    describe: "id",
  });
  const touch = await cdpTouch(page);
  const outside = await pointOutside(page, point, `#${selectId}`);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  expect(await selectState(page)).toEqual(before);
  expect(await recordedChanges(page)).toEqual([]);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect
    .poll(async () => (await touches.events()).map(({ type }) => type))
    .toEqual(["touchstart", "touchmove", "touchend"]);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: selectId },
    {
      type: "touchmove",
      trusted: true,
      count: 1,
      target: selectId,
      ...outside,
    },
    { type: "touchend", trusted: true, count: 0, target: selectId },
  ]);
  await nextFrames(page);
  expect(await selectState(page)).toEqual(before);
  expect(await recordedChanges(page)).toEqual([]);
}

describe("default variant", () => {
  test("[SL-T01] A touch press on the select that slides off changes nothing", async () => {
    await withDevicePage("default", async (page) =>
      expectTouchPressAndSlideOffChangesNothing(
        page,
        await centerOf(selectLocator(page)),
      ),
    );
  });
});

describe("multiple variant", () => {
  test("[SL-T01] A touch press on an option that slides off changes nothing", async () => {
    await withDevicePage("multiple", async (page) =>
      expectTouchPressAndSlideOffChangesNothing(
        page,
        await optionPoint(page, 2),
      ),
    );
  });

  /**
   * Scenario: on an emulated phone, a script selects the touched option on
   * touchstart and fires change.
   * Expected: the touch cancellation check rejects the choice made while the
   * finger is down.
   */
  test(
    "[SL-T01] A list that chooses on touch start fails the touch cancellation check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("multiple", async (page) => {
        await selectLocator(page).evaluate((element) =>
          element.addEventListener("touchstart", () => {
            element.selectedIndex = 2;
            element.dispatchEvent(new Event("change", { bubbles: true }));
          }),
        );
        await expect(
          expectTouchPressAndSlideOffChangesNothing(
            page,
            await optionPoint(page, 2),
          ),
        ).rejects.toThrow(/to deeply equal/);
      });
    },
  );
});
