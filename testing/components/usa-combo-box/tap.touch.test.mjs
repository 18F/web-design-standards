import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-combo-box/fixture.mjs";
import { expectComboContentFits } from "#components/usa-combo-box/assertions.mjs";

const withFixturePage = useDeviceBrowser({ startFixtureServer });

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    expect(await page.locator('[role="combobox"]').count()).toBe(1);
    await expectComboContentFits(page);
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
  await expectComboContentFits(page);
  await page.getByRole("option", { name, exact: true }).tap();
  expect(await combobox.getAttribute("aria-expanded")).toBe("false");
}

const tapClear = (page) =>
  page.getByRole("button", { name: "Clear the select contents" }).tap();

async function expectRotationKeepsValue(page) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  await tapChoice(page, "Blackberry");
  await expectValue(page, "blackberry", "Blackberry");
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectValue(page, "blackberry", "Blackberry");
  await expectComboContentFits(page);
  await tapChoice(page, "Yuzu");
  await expectValue(page, "yuzu", "Yuzu");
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
  await tapChoice(page, "Blackberry");
  await expectValue(page, "blackberry", "Blackberry");
  await tapClear(page);
  await expectValue(page, "", "");
  expect(await touches.events()).toMatchObject(
    ["Toggle the dropdown list", "Blackberry", "Clear the select contents"].map(
      (name) => ({ type: "touchstart", trusted: true, count: 1, target: name }),
    ),
  );
}

describe("default variant", () => {
  test("[CX-T01] Rotation keeps the chosen value and the combo box stays usable", async () => {
    await withDevicePage("default", expectRotationKeepsValue);
  });

  test("[CX-T02] Single-finger taps open the list, choose an option and clear it", async () => {
    await withDevicePage("default", expectSingleContactTaps);
  });
});

describe("preset configuration", () => {
  test("[CX-T01] Rotation keeps the chosen value and the combo box stays usable", async () => {
    await withDevicePage("preset", expectRotationKeepsValue);
  });

  test("[CX-T02] Single-finger taps open the list, choose an option and clear it", async () => {
    await withDevicePage("preset", expectSingleContactTaps);
  });
});

describe("placeholder configuration", () => {
  test("[CX-T01] Rotation keeps the chosen value and the combo box stays usable", async () => {
    await withDevicePage("placeholder", expectRotationKeepsValue);
  });

  test("[CX-T02] Single-finger taps open the list, choose an option and clear it", async () => {
    await withDevicePage("placeholder", expectSingleContactTaps);
  });
});
