import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import {
  openCalendar,
  selectionButton,
} from "#components/usa-date-picker/calendar.mjs";
import { end, start } from "#components/usa-date-range-picker/range.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({
  startFixtureServer,
  contextOptions,
  preparePage,
});

const targets = {
  "end toggle": end.toggle,
  "next month": `${end.openCalendar} .usa-date-picker__calendar__next-month`,
  "end date": `${end.openCalendar} .usa-date-picker__calendar__date--current-month[data-day="16"]`,
};

const state = (page) =>
  page.evaluate(
    (selectors) => ({
      start: document.querySelector(selectors.start).value,
      shown: document.querySelector(selectors.shown).value,
      submitted: document.querySelector(selectors.submitted).value,
      open: document.querySelector(selectors.open) !== null,
      month:
        document.querySelector(selectors.month)?.textContent.trim() ?? null,
    }),
    {
      start: start.internal,
      shown: end.input,
      submitted: end.internal,
      open: openCalendar,
      month: `${end.openCalendar} ${selectionButton("month")}`,
    },
  );

/**
 * Opens the end calendar unless `target` is its toggle, presses the target's
 * center, runs `between` while the finger is down, ends the touch with
 * `endType` and returns the state before the press and after the release.
 */
async function touchTarget(variant, target, { between, endType }) {
  return withDevicePage(variant, async (page) => {
    await page.waitForSelector(end.input);
    if (target !== "end toggle") await page.locator(end.toggle).tap();
    const point = await centerOf(page.locator(targets[target]));
    const before = await state(page);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend", "touchcancel"],
    });
    const touch = await cdpTouch(page);
    await touch("touchStart", point);
    await expect
      .poll(() => touches.events())
      .toEqual([{ type: "touchstart", trusted: true, count: 1, ...point }]);
    expect(await state(page), "Press alone must not activate").toEqual(before);
    await between?.({ page, touch, point, before, touches });
    await touch(endType);
    await expect
      .poll(async () => (await touches.events()).at(-1))
      .toMatchObject({ type: endType.toLowerCase(), trusted: true, count: 0 });
    // Lets the release-generated click dispatch before reading state.
    await nextFrames(page);
    return { before, after: await state(page) };
  });
}

async function moveOutside({ page, touch, point, before, touches }) {
  const outside = await pointOutside(page, point, end.root);
  await touch("touchMove", outside);
  await expect
    .poll(async () =>
      (await touches.events()).some(
        (event) => event.type === "touchmove" && event.trusted,
      ),
    )
    .toBe(true);
  expect(await state(page), "State after moving outside").toEqual(before);
}

/**
 * Releasing on the end toggle opens the end calendar on `month`, on its next
 * month button shows `next`, and on the 16th commits `date` as the end date
 * while the start date stays.
 */
async function expectReleaseActivates(variant, { month, next, date }) {
  const release = { endType: "touchEnd" };
  const opened = await touchTarget(variant, "end toggle", release);
  expect(opened.before.open, "Calendar open before the toggle").toBe(false);
  expect(opened.after, "State after the end toggle").toEqual({
    ...opened.before,
    open: true,
    month,
  });
  const moved = await touchTarget(variant, "next month", release);
  expect(moved.after, "State after the next month button").toEqual({
    ...moved.before,
    month: next,
  });
  const chosen = await touchTarget(variant, "end date", release);
  expect(chosen.after, "State after the end date").toEqual({
    ...chosen.before,
    ...date,
    open: false,
    month: null,
  });
}

async function expectNothingActivates(variant, gesture) {
  for (const target of Object.keys(targets)) {
    const { before, after } = await touchTarget(variant, target, gesture);
    expect(after, `State after the ${target} gesture`).toEqual(before);
  }
}

const moveThenRelease = { between: moveOutside, endType: "touchEnd" };
const cancel = { endType: "touchCancel" };

describe("default variant", () => {
  test("[DR-T03] Releasing on the end toggle, next month button or an end date activates it only on release", async () => {
    await expectReleaseActivates("default", {
      month: "June",
      next: "July",
      date: { shown: "06/16/2026", submitted: "2026-06-16" },
    });
  });

  test("[DR-T03] Moving outside before release activates none of the end toggle, next month button or dates", async () => {
    await expectNothingActivates("default", moveThenRelease);
  });

  test("[DR-T03] A cancelled touch activates none of the end toggle, next month button or dates", async () => {
    await expectNothingActivates("default", cancel);
  });
});

describe("default-date variant", () => {
  test("[DR-T03] Releasing on the end toggle, next month button or an end date activates it only on release", async () => {
    await expectReleaseActivates("default-date", {
      month: "March",
      next: "April",
      date: { shown: "03/16/1995", submitted: "1995-03-16" },
    });
  });

  test("[DR-T03] Moving outside before release activates none of the end toggle, next month button or dates", async () => {
    await expectNothingActivates("default-date", moveThenRelease);
  });

  test("[DR-T03] A cancelled touch activates none of the end toggle, next month button or dates", async () => {
    await expectNothingActivates("default-date", cancel);
  });
});
