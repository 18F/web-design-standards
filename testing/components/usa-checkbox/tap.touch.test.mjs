import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";
import { expectCheckboxLabelsFit } from "#components/usa-checkbox/fit.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer });

async function douglassChoice(page) {
  const input = page.locator('input[value="frederick-douglass"]');
  const label = page.locator(`label[for="${await input.getAttribute("id")}"]`);
  return { input, label };
}

const isCheckedByValue = (page, value) =>
  page.locator(`input[value="${value}"]`).isChecked();

describe("default variant", () => {
  test("[CB-T03] Rotation preserves selection, readable labels and usable controls", async () => {
    await withDevicePage("default", async (page) => {
      const { input, label } = await douglassChoice(page);
      expect(await isOrientation(page, "portrait")).toBe(true);
      await expectCheckboxLabelsFit(page);
      await label.tap();
      expect(await input.isChecked()).toBe(true);
      await rotateToLandscape(page);
      expect(await isOrientation(page, "landscape")).toBe(true);
      await expectCheckboxLabelsFit(page);
      expect(await input.isChecked()).toBe(true);
      await label.tap();
      expect(await input.isChecked()).toBe(false);
    });
  });

  test("[CB-T04] A single-finger tap toggles only the associated checkbox", async () => {
    await withDevicePage("default", async (page) => {
      const { input, label } = await douglassChoice(page);
      const touches = await recordTouches(page);
      expect(await input.isChecked()).toBe(false);
      await label.tap();
      expect(await touches.events()).toMatchObject([
        { type: "touchstart", count: 1, trusted: true },
      ]);
      expect(await input.isChecked()).toBe(true);
      expect(await isCheckedByValue(page, "sojourner-truth")).toBe(true);
      expect(await isCheckedByValue(page, "booker-t-washington")).toBe(false);
      await label.tap();
      expect(await input.isChecked()).toBe(false);
    });
  });
});

describe("tile variant", () => {
  test("[CB-T03] Rotation preserves selection, readable labels and usable controls", async () => {
    await withDevicePage("tile", async (page) => {
      const { input, label } = await douglassChoice(page);
      expect(await isOrientation(page, "portrait")).toBe(true);
      await expectCheckboxLabelsFit(page);
      await label.tap();
      expect(await input.isChecked()).toBe(true);
      await rotateToLandscape(page);
      expect(await isOrientation(page, "landscape")).toBe(true);
      await expectCheckboxLabelsFit(page);
      expect(await input.isChecked()).toBe(true);
      await label.tap();
      expect(await input.isChecked()).toBe(false);
    });
  });

  test("[CB-T04] A single-finger tap toggles only the associated checkbox", async () => {
    await withDevicePage("tile", async (page) => {
      const { input, label } = await douglassChoice(page);
      const touches = await recordTouches(page);
      expect(await input.isChecked()).toBe(false);
      await label.tap();
      expect(await touches.events()).toMatchObject([
        { type: "touchstart", count: 1, trusted: true },
      ]);
      expect(await input.isChecked()).toBe(true);
      expect(await isCheckedByValue(page, "sojourner-truth")).toBe(true);
      expect(await isCheckedByValue(page, "booker-t-washington")).toBe(false);
      await label.tap();
      expect(await input.isChecked()).toBe(false);
    });
  });
});
