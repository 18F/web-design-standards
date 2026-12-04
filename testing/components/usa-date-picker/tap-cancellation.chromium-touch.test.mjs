import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import {
  input,
  internal,
  openCalendar,
  selectionButton,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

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
  toggle,
  "next month": `${openCalendar} .usa-date-picker__calendar__next-month`,
  date: `${openCalendar} .usa-date-picker__calendar__date--current-month[data-day="16"]`,
};

const state = (page) =>
  page.evaluate(
    (selectors) => ({
      shown: document.querySelector(selectors.shown).value,
      submitted: document.querySelector(selectors.submitted).value,
      open: document.querySelector(selectors.open) !== null,
      month:
        document.querySelector(selectors.month)?.textContent.trim() ?? null,
    }),
    {
      shown: input,
      submitted: internal,
      open: openCalendar,
      month: `${openCalendar} ${selectionButton("month")}`,
    },
  );

/**
 * Opens the calendar unless `target` is the toggle, presses the target's
 * center, runs `between` while the finger is down, ends the touch with
 * `endType` and returns the state before the press and after the release.
 */
async function touchTarget(variant, target, { between, endType }) {
  return withDevicePage(variant, async (page) => {
    await page.waitForSelector(input);
    if (target !== "toggle") await page.locator(toggle).tap();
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
  const outside = await pointOutside(page, point, ".usa-date-picker");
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
 * Releasing on the toggle opens the calendar on the fixed date's month, on
 * the next month button shows `next`, and on June 16 or March 16 commits it.
 */
async function expectReleaseActivates(variant, { month, next, date }) {
  const release = { endType: "touchEnd" };
  const opened = await touchTarget(variant, "toggle", release);
  expect(opened.before.open, "Calendar open before the toggle").toBe(false);
  expect(opened.after, "State after the toggle").toEqual({
    ...opened.before,
    open: true,
    month,
  });
  const moved = await touchTarget(variant, "next month", release);
  expect(moved.after, "State after the next month button").toEqual({
    ...moved.before,
    month: next,
  });
  const chosen = await touchTarget(variant, "date", release);
  expect(chosen.after, "State after the date").toEqual({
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
  test("[DP-T03] Releasing on the toggle, the next month button or a date activates it only on release", async () => {
    await expectReleaseActivates("default", {
      month: "June",
      next: "July",
      date: { shown: "06/16/2026", submitted: "2026-06-16" },
    });
  });

  test("[DP-T03] Moving outside before release activates none of the toggle, the next month button or a date", async () => {
    await expectNothingActivates("default", moveThenRelease);
  });

  test("[DP-T03] A cancelled touch activates none of the toggle, the next month button or a date", async () => {
    await expectNothingActivates("default", cancel);
  });
});

describe("default-date variant", () => {
  test("[DP-T03] Releasing on the toggle, the next month button or a date activates it only on release", async () => {
    await expectReleaseActivates("default-date", {
      month: "March",
      next: "April",
      date: { shown: "03/16/1995", submitted: "1995-03-16" },
    });
  });

  test("[DP-T03] Moving outside before release activates none of the toggle, the next month button or a date", async () => {
    await expectNothingActivates("default-date", moveThenRelease);
  });

  test("[DP-T03] A cancelled touch activates none of the toggle, the next month button or a date", async () => {
    await expectNothingActivates("default-date", cancel);
  });
});
