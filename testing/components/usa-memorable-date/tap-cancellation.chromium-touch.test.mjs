import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";
import { activeMatches, isFocused } from "#support/focus.mjs";
import {
  day,
  emptyValues,
  month,
  values,
  year,
} from "#components/usa-memorable-date/date.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies separate
 * trusted touch phases here. This is device emulation, not physical hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** Whether any field of the example has focus. */
const fieldFocused = (page) =>
  activeMatches(page, "#memorable-date-example :is(input, select)");

/**
 * Opens the default example with touches recorded on the labels and hands
 * `run` the center of `field`'s label and a CDP touch driver.
 */
async function withLabelTouch(field, run) {
  await withDevicePage("default", async (page) => {
    const point = await centerOf(page.locator(`label[for="${field.id}"]`));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "label",
      describe: "for",
    });
    await run({ page, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * A touch press on `field`'s label moves no focus, and release inside the
 * label focuses the field without entering anything.
 */
async function expectPressThenReleaseFocuses(field) {
  await withLabelTouch(field, async ({ page, point, touches, touch }) => {
    await touch("touchStart", point);
    await expect
      .poll(() => touches.events())
      .toEqual([
        {
          type: "touchstart",
          trusted: true,
          count: 1,
          target: field.id,
          ...point,
        },
      ]);
    expect(await fieldFocused(page), "A field focused before release").toBe(
      false,
    );
    await touch("touchEnd");
    await expect.poll(() => isFocused(page.locator(`#${field.id}`))).toBe(true);
    expect((await touches.events())[1]).toMatchObject({
      type: "touchend",
      trusted: true,
      count: 0,
      target: field.id,
    });
    expect(await values(page)).toEqual(emptyValues);
  });
}

/**
 * A touch press on `field`'s label that slides off before release moves no
 * focus and enters nothing.
 */
async function expectSlideOffFocusesNothing(field) {
  await withLabelTouch(field, async ({ page, point, touches, touch }) => {
    await touch("touchStart", point);
    await expect.poll(() => touches.count()).toBe(1);
    const outside = await pointOutside(page, point, "label");
    await touch("touchMove", outside);
    await expect.poll(() => touches.count()).toBe(2);
    expect((await touches.events())[1]).toMatchObject({
      type: "touchmove",
      trusted: true,
      count: 1,
      x: outside.x,
      y: outside.y,
    });
    await touch("touchEnd");
    await expect.poll(() => touches.count()).toBe(3);
    expect((await touches.events())[2]).toMatchObject({
      type: "touchend",
      trusted: true,
      count: 0,
      target: field.id,
    });
    await nextFrames(page);
    expect(await fieldFocused(page), "A field focused after sliding off").toBe(
      false,
    );
    expect(await values(page)).toEqual(emptyValues);
  });
}

describe("default variant", () => {
  test("[MM-T01] A touch press on the Month label moves no focus and release inside focuses the field", async () => {
    await expectPressThenReleaseFocuses(month);
  });

  test("[MM-T01] Moving off the Month label before release moves no focus", async () => {
    await expectSlideOffFocusesNothing(month);
  });

  test("[MM-T01] A touch press on the Day label moves no focus and release inside focuses the field", async () => {
    await expectPressThenReleaseFocuses(day);
  });

  test("[MM-T01] Moving off the Day label before release moves no focus", async () => {
    await expectSlideOffFocusesNothing(day);
  });

  test("[MM-T01] A touch press on the Year label moves no focus and release inside focuses the field", async () => {
    await expectPressThenReleaseFocuses(year);
  });

  test("[MM-T01] Moving off the Year label before release moves no focus", async () => {
    await expectSlideOffFocusesNothing(year);
  });
});
