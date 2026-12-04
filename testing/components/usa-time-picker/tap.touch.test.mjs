import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-time-picker/fixture.mjs";
import { expectTimePickerContentFits } from "#components/usa-time-picker/assertions.mjs";

const withFixturePage = useDeviceBrowser({ startFixtureServer });

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    expect(await page.locator('[role="combobox"]').count()).toBe(1);
    await expectTimePickerContentFits(page);
    await run(page);
  });
}

async function expectValue(page, value, text) {
  expect(await page.locator("select").inputValue()).toBe(value);
  expect(await page.getByRole("combobox").inputValue()).toBe(text);
}

async function tapChoice(page, name) {
  const combobox = page.getByRole("combobox");
  await page.getByRole("button", { name: "Toggle the dropdown list" }).tap();
  expect(await combobox.getAttribute("aria-expanded")).toBe("true");
  await expectTimePickerContentFits(page);
  await page.getByRole("option", { name, exact: true }).tap();
  expect(await combobox.getAttribute("aria-expanded")).toBe("false");
}

const tapClear = (page) =>
  page.getByRole("button", { name: "Clear the select contents" }).tap();

async function expectRotationKeepsValue(page) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  await tapChoice(page, "9:30am");
  await expectValue(page, "09:30", "9:30am");
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectValue(page, "09:30", "9:30am");
  await expectTimePickerContentFits(page);
  await tapChoice(page, "4:00pm");
  await expectValue(page, "16:00", "4:00pm");
  await tapClear(page);
  await expectValue(page, "", "");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
}

/**
 * Records each touchstart with the accessible name of the button or option it
 * lands on.
 */
async function expectSingleContactTaps(page) {
  const touches = await recordTouches(page, {
    within: "button,[role=option]",
    describe: (target) =>
      target.getAttribute("aria-label") || target.textContent.trim(),
  });
  await tapChoice(page, "9:30am");
  await expectValue(page, "09:30", "9:30am");
  await tapClear(page);
  await expectValue(page, "", "");
  expect(await touches.events()).toMatchObject(
    ["Toggle the dropdown list", "9:30am", "Clear the select contents"].map(
      (name) => ({ type: "touchstart", trusted: true, count: 1, target: name }),
    ),
  );
}

describe("default variant", () => {
  test("[TP-T01] Rotation keeps the chosen time and the time picker stays usable", async () => {
    await withDevicePage("default", expectRotationKeepsValue);
  });

  test("[TP-T02] Single-finger taps open the list, choose a time and clear it", async () => {
    await withDevicePage("default", expectSingleContactTaps);
  });
});

describe("default value variant", () => {
  test("[TP-T01] Rotation keeps the chosen time and the time picker stays usable", async () => {
    await withDevicePage("default-value", expectRotationKeepsValue);
  });

  test("[TP-T02] Single-finger taps open the list, choose a time and clear it", async () => {
    await withDevicePage("default-value", expectSingleContactTaps);
  });
});

describe("limits configuration", () => {
  test("[TP-T02] Single-finger taps open the list, choose an allowed time and clear it", async () => {
    await withDevicePage("limits", expectSingleContactTaps);
  });
});
