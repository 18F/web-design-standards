import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import { expectCalendarViewFits } from "#components/usa-date-picker/fit.mjs";
import { openCalendar } from "#components/usa-date-picker/calendar.mjs";
import { expectFieldsFit } from "#components/usa-date-range-picker/fit.mjs";
import { end, start } from "#components/usa-date-range-picker/range.mjs";

const withFixturePage = useDeviceBrowser({
  startFixtureServer,
  contextOptions,
  preparePage,
});

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    await page.waitForSelector(end.input);
    await expectFieldsFit(page);
    await run(page);
  });
}

/** Both toggles share one name, so each tap is scoped to its picker. */
const tapButton = (page, picker, name) =>
  page.locator(picker.root).getByRole("button", { name, exact: true }).tap();

async function expectValue(page, picker, { shown, submitted }) {
  expect(
    await page.locator(picker.input).inputValue(),
    `${picker.side} field value`,
  ).toBe(shown);
  expect(
    await page.locator(picker.internal).inputValue(),
    `${picker.side} submitted value`,
  ).toBe(submitted);
}

/**
 * Taps the toggle of `picker`, checks its date view is the only one open and
 * fits, taps the `navigation` button when given and taps `date`.
 */
async function tapDate(page, picker, date, { navigation } = {}) {
  await tapButton(page, picker, "Toggle calendar");
  expect(
    await page.locator(picker.openCalendar).count(),
    `Open ${picker.side} calendar count`,
  ).toBe(1);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
  await expectCalendarViewFits(page, "date");
  if (navigation) await tapButton(page, picker, navigation);
  await tapButton(page, picker, date.name);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
}

/**
 * In portrait, taps a start date, rotates to landscape and checks the start
 * date stays, then taps an end date in the next month, all without
 * horizontal scrolling.
 */
async function expectRotationKeepsRange(page, first, second) {
  expect(
    await isOrientation(page, "portrait"),
    "Page must be in portrait",
  ).toBe(true);
  await tapDate(page, start, first);
  await expectValue(page, start, first);
  await rotateToLandscape(page);
  expect(
    await isOrientation(page, "landscape"),
    "Page must be in landscape",
  ).toBe(true);
  await expectValue(page, start, first);
  await expectFieldsFit(page);
  await tapDate(page, end, second, {
    navigation: "Navigate forward one month",
  });
  await expectValue(page, start, first);
  await expectValue(page, end, second);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
    "Horizontal overflow",
  ).toBeLessThanOrEqual(1);
}

/**
 * Taps the start toggle and a start date, then the end toggle, the next
 * month button and an end date, recording the finger count, trust and target
 * name of each touchstart.
 */
async function expectSingleContactTaps(page, first, second) {
  const touches = await recordTouches(page, {
    within: "button",
    describe: (target) =>
      target.getAttribute("aria-label") || target.textContent.trim(),
  });
  await tapDate(page, start, first);
  await tapDate(page, end, second, {
    navigation: "Navigate forward one month",
  });
  await expectValue(page, start, first);
  await expectValue(page, end, second);
  expect(await touches.events(), "Touches").toMatchObject(
    [
      "Toggle calendar",
      first.name,
      "Toggle calendar",
      "Navigate forward one month",
      second.name,
    ].map((name) => ({
      type: "touchstart",
      trusted: true,
      count: 1,
      target: name,
    })),
  );
}

const june16 = {
  name: "16 June 2026 Tuesday",
  shown: "06/16/2026",
  submitted: "2026-06-16",
};
const july1 = {
  name: "1 July 2026 Wednesday",
  shown: "07/01/2026",
  submitted: "2026-07-01",
};
const march7 = {
  name: "7 March 1995 Tuesday",
  shown: "03/07/1995",
  submitted: "1995-03-07",
};
const april3 = {
  name: "3 April 1995 Monday",
  shown: "04/03/1995",
  submitted: "1995-04-03",
};

describe("default variant", () => {
  test("[DR-T01] Rotation keeps the chosen start date and the range stays usable", async () => {
    await withDevicePage("default", (page) =>
      expectRotationKeepsRange(page, june16, july1),
    );
  });

  test("[DR-T02] Single-finger taps open both calendars, change the month and choose a range", async () => {
    await withDevicePage("default", (page) =>
      expectSingleContactTaps(page, june16, july1),
    );
  });
});

describe("default-date variant", () => {
  test("[DR-T01] Rotation keeps the chosen start date and the range stays usable", async () => {
    await withDevicePage("default-date", (page) =>
      expectRotationKeepsRange(page, march7, april3),
    );
  });

  test("[DR-T02] Single-finger taps open both calendars, change the month and choose a range", async () => {
    await withDevicePage("default-date", (page) =>
      expectSingleContactTaps(page, march7, april3),
    );
  });
});
