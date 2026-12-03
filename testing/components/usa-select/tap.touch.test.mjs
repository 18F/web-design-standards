import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-select/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectLabelAndSelectFit } from "#components/usa-select/fit.mjs";
import {
  chosen,
  optionPoint,
  recordChanges,
  recordedChanges,
  selectId,
  selectLocator,
  selectState,
} from "#components/usa-select/select.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input.
 * This is device emulation, not physical hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** The label and select fit in portrait and after rotating to landscape. */
async function expectFitsInBothOrientations(page) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  await expectLabelAndSelectFit(page);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectLabelAndSelectFit(page);
}

/**
 * On an emulated phone, a tap focuses the select without changing its
 * choice. The options it opens are the device's own picker, which the page
 * cannot reach. The label and select fit without horizontal scrolling in
 * portrait and after rotating to landscape, and the rotation keeps focus and
 * the choice.
 */
async function expectTapFocusesAndRotate(page) {
  const select = selectLocator(page);
  await recordChanges(page);
  await select.tap();
  expect(await isFocused(select)).toBe(true);
  expect(await selectState(page)).toEqual(await chosen(page, 0));
  await expectFitsInBothOrientations(page);
  expect(await isFocused(select)).toBe(true);
  expect(await selectState(page)).toEqual(await chosen(page, 0));
  expect(await recordedChanges(page)).toEqual([]);
}

/**
 * On an emulated phone, one tap on Option B in the list that allows several
 * choices selects it and commits once, and a tap on Option E selects that
 * option too. Chromium's touch input adds it to the choice and WebKit's
 * replaces the choice, so only the tapped option is required. The list fits
 * in portrait and after rotating to landscape, and the rotation keeps the
 * choice.
 */
async function expectTapsSelectOptionsAndRotate(page) {
  await recordChanges(page);
  const touches = await recordTouches(page, { describe: "id" });
  const second = await optionPoint(page, 2);
  await page.touchscreen.tap(second.x, second.y);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1 },
  ]);
  await expect
    .poll(async () => (await selectState(page)).selected)
    .toEqual([2]);
  expect(await recordedChanges(page)).toEqual([[2]]);
  const fifth = await optionPoint(page, 4);
  await page.touchscreen.tap(fifth.x, fifth.y);
  await expect
    .poll(async () => (await selectState(page)).selected)
    .toContain(4);
  expect(await recordedChanges(page)).toHaveLength(2);
  expect(await page.evaluate(() => document.activeElement.id)).toBe(selectId);
  const selected = await selectState(page);
  await expectFitsInBothOrientations(page);
  expect(await selectState(page)).toEqual(selected);
}

describe("default variant", () => {
  test("[SL-T02] A tap focuses the select, and it fits in portrait and landscape", async () => {
    await withDevicePage("default", expectTapFocusesAndRotate);
  });

  /**
   * Scenario: on an emulated phone, the label is held to 4px tall with
   * hidden overflow.
   * Expected: the device fit check rejects the clipped label.
   */
  test(
    "[SL-T02] A clipped label fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content: ".usa-label { height: 4px; overflow: hidden; }",
        });
        await expect(expectTapFocusesAndRotate(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});

describe("multiple variant", () => {
  test("[SL-T03] A tap selects the option it lands on, and the list fits in portrait and landscape", async () => {
    await withDevicePage("multiple", expectTapsSelectOptionsAndRotate);
  });

  /**
   * Scenario: on an emulated phone, a script clears the choice after each
   * change event.
   * Expected: the tap check rejects the list that drops the tapped option.
   */
  test(
    "[SL-T03] A list that drops the tapped option fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("multiple", async (page) => {
        await selectLocator(page).evaluate((element) =>
          element.addEventListener("change", () => {
            element.selectedIndex = -1;
          }),
        );
        await expect(expectTapsSelectOptionsAndRotate(page)).rejects.toThrow(
          /to deeply equal/,
        );
      });
    },
  );
});
