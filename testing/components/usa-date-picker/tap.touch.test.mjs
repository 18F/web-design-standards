import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import {
  expectCalendarViewFits,
  expectFieldContentFits,
} from "#components/usa-date-picker/fit.mjs";
import {
  input,
  internal,
  openCalendar,
} from "#components/usa-date-picker/calendar.mjs";

const withFixturePage = useDeviceBrowser({
  startFixtureServer,
  contextOptions,
  preparePage,
});

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    await page.waitForSelector(input);
    await expectFieldContentFits(page);
    await run(page);
  });
}

const tapButton = (page, name) =>
  page.getByRole("button", { name, exact: true }).tap();

async function expectValue(page, shown, submitted) {
  expect(await page.locator(input).inputValue(), "Field value").toBe(shown);
  expect(await page.locator(internal).inputValue(), "Submitted value").toBe(
    submitted,
  );
}

/**
 * Taps the toggle, checks the open date view fits, taps the `navigation`
 * button when given and taps `date`.
 */
async function tapDate(page, date, { navigation } = {}) {
  await tapButton(page, "Toggle calendar");
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
  await expectCalendarViewFits(page, "date");
  if (navigation) await tapButton(page, navigation);
  await tapButton(page, date);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    0,
  );
}

/**
 * In portrait, taps a date, rotates to landscape and checks the date stays,
 * then taps a date in the next month, all without horizontal scrolling.
 */
async function expectRotationKeepsDate(page, first, second) {
  expect(
    await isOrientation(page, "portrait"),
    "Page must be in portrait",
  ).toBe(true);
  await tapDate(page, first.name);
  await expectValue(page, first.shown, first.submitted);
  await rotateToLandscape(page);
  expect(
    await isOrientation(page, "landscape"),
    "Page must be in landscape",
  ).toBe(true);
  await expectValue(page, first.shown, first.submitted);
  await expectFieldContentFits(page);
  await tapDate(page, second.name, {
    navigation: "Navigate forward one month",
  });
  await expectValue(page, second.shown, second.submitted);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
    "Horizontal overflow",
  ).toBeLessThanOrEqual(1);
}

/**
 * Taps the toggle, the next month button and a date, recording the finger
 * count, trust and target name of each touchstart.
 */
async function expectSingleContactTaps(page, date) {
  const touches = await recordTouches(page, {
    within: "button",
    describe: (target) =>
      target.getAttribute("aria-label") || target.textContent.trim(),
  });
  await tapDate(page, date.name, { navigation: "Navigate forward one month" });
  await expectValue(page, date.shown, date.submitted);
  expect(await touches.events(), "Touches").toMatchObject(
    ["Toggle calendar", "Navigate forward one month", date.name].map(
      (name) => ({ type: "touchstart", trusted: true, count: 1, target: name }),
    ),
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
  test("[DP-T01] Rotation keeps the chosen date and the date picker stays usable", async () => {
    await withDevicePage("default", (page) =>
      expectRotationKeepsDate(page, june16, july1),
    );
  });

  test("[DP-T02] Single-finger taps open the calendar, change the month and choose a date", async () => {
    await withDevicePage("default", (page) =>
      expectSingleContactTaps(page, july1),
    );
  });
});

describe("default-date variant", () => {
  test("[DP-T01] Rotation keeps the chosen date and the date picker stays usable", async () => {
    await withDevicePage("default-date", (page) =>
      expectRotationKeepsDate(page, march7, april3),
    );
  });

  test("[DP-T02] Single-finger taps open the calendar, change the month and choose a date", async () => {
    await withDevicePage("default-date", (page) =>
      expectSingleContactTaps(page, april3),
    );
  });
});
