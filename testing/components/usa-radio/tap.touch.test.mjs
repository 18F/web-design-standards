import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { expectRadioLabelsFit } from "#components/usa-radio/fit.mjs";
import { radioIds } from "#components/usa-radio/example.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. This
 * is device emulation, not physical hardware.
 */
const withFixturePage = useDeviceBrowser({ startFixtureServer });

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    await run({ page, ids: radioIds(variant) });
  });
}

async function expectOnlySelected(page, ids, selected) {
  for (const id of ids)
    expect(await page.locator(`#${id}`).isChecked(), id).toBe(id === selected);
  expect(await page.locator('input[type="radio"]:checked').count()).toBe(1);
}

async function expectRotationRetainsSelection({ page, ids }) {
  const [, douglass, washington] = ids;
  expect(await isOrientation(page, "portrait")).toBe(true);
  await expectRadioLabelsFit(page);
  await page.locator(`label[for="${douglass}"]`).tap();
  await expectOnlySelected(page, ids, douglass);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectRadioLabelsFit(page);
  await expectOnlySelected(page, ids, douglass);
  await page.locator(`label[for="${washington}"]`).tap();
  await expectOnlySelected(page, ids, washington);
}

async function expectSingleTapsSelectExactlyOne({ page, ids }) {
  const [truth, douglass, washington] = ids;
  const order = [truth, douglass, washington, truth];
  const touches = await recordTouches(page, {
    within: "label",
    describe: "for",
  });
  for (const id of order) {
    await page.locator(`label[for="${id}"]`).tap();
    await expectOnlySelected(page, ids, id);
  }
  expect(await touches.events()).toMatchObject(
    order.map((id) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: id,
    })),
  );
}

describe("default variant", () => {
  test("[RB-T01] Rotation preserves selection, readable labels and usable controls", async () => {
    await withDevicePage("default", expectRotationRetainsSelection);
  });

  test("[RB-T02] A single-finger tap selects only the tapped radio", async () => {
    await withDevicePage("default", expectSingleTapsSelectExactlyOne);
  });
});

describe("tile variant", () => {
  test("[RB-T01] Rotation preserves selection, readable labels and usable controls", async () => {
    await withDevicePage("tile", expectRotationRetainsSelection);
  });

  test("[RB-T02] A single-finger tap selects only the tapped radio", async () => {
    await withDevicePage("tile", expectSingleTapsSelectExactlyOne);
  });
});
