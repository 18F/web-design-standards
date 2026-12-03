import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { clickCenter } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  checkedCount,
  isChecked,
  radioIds,
} from "#components/usa-radio/example.mjs";

/**
 * Clicks the label's center with the mouse: Playwright may reject locator.click
 * when the label's control is disabled or aria-disabled.
 */
const clickLabelCenter = (page, id) =>
  clickCenter(page, page.locator(`label[for="${id}"]`));

/**
 * The three enabled labels, measured against every label and button.
 */
async function expectLabelTargetsMeetMinimumSize(page) {
  const labels = await expectTargetSizeMinimum(
    page.locator(".usa-radio__label"),
    { others: page.locator(".usa-radio__label, button"), minimumCount: 3 },
  );
  expect(labels).toHaveLength(3);
}

describe("default variant", () => {
  const [truth, douglass, washington, carver] = radioIds("default");

  test("[RB-P01] Label targets are at least 24px or spaced apart", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await expectLabelTargetsMeetMinimumSize(page);
  });

  test("[RB-P02] Clicking a label selects only its radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, truth)).toBe(false);
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
    await page.locator(`label[for="${washington}"]`).click();
    expect(await isChecked(page, douglass)).toBe(false);
    expect(await isChecked(page, washington)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });

  test("[RB-P03] A natively disabled radio cannot be selected through its label", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    expect(await page.locator(`#${carver}`).isDisabled()).toBe(true);
    await clickLabelCenter(page, carver);
    expect(await isChecked(page, carver)).toBe(false);
    expect(await isChecked(page, truth)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });

  test("[RB-P04] Pressing then moving off the label cancels pointer activation", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    const box = await page.locator(`label[for="${douglass}"]`).boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    expect(await isChecked(page, douglass)).toBe(false);
    await page.mouse.move(1, 1);
    await page.mouse.up();
    expect(await isChecked(page, truth)).toBe(true);
    expect(await isChecked(page, douglass)).toBe(false);
  });
});

describe("tile variant", () => {
  const [truth, douglass, washington, carver] = radioIds("tile");

  test("[RB-P01] Label targets are at least 24px or spaced apart", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await expectLabelTargetsMeetMinimumSize(page);
  });

  test("[RB-P02] Clicking a label selects only its radio", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, truth)).toBe(false);
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
    await page.locator(`label[for="${washington}"]`).click();
    expect(await isChecked(page, douglass)).toBe(false);
    expect(await isChecked(page, washington)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });

  test("[RB-P03] A natively disabled radio cannot be selected through its label", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    expect(await page.locator(`#${carver}`).isDisabled()).toBe(true);
    await clickLabelCenter(page, carver);
    expect(await isChecked(page, carver)).toBe(false);
    expect(await isChecked(page, truth)).toBe(true);
    expect(await checkedCount(page)).toBe(1);
  });

  test("[RB-P04] Pressing then moving off the label cancels pointer activation", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    const box = await page.locator(`label[for="${douglass}"]`).boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    expect(await isChecked(page, douglass)).toBe(false);
    await page.mouse.move(1, 1);
    await page.mouse.up();
    expect(await isChecked(page, truth)).toBe(true);
    expect(await isChecked(page, douglass)).toBe(false);
  });
});

/**
 * The aria-disabled tests stay tagged until Space, the arrow keys and label
 * activation all preserve the selection in the standard and tile variants.
 */
describe("aria-disabled variant", () => {
  const [truth, douglass] = radioIds("aria-disabled");

  /**
   * Scenario: in the aria-disabled default group, click the second radio's
   * label.
   * Expected: the shipped first-radio selection stays the only selected option.
   */
  test(
    "[RB-P05] Clicking the label leaves an aria-disabled radio unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await clickLabelCenter(page, douglass);
      expect(await isChecked(page, truth)).toBe(true);
      expect(await isChecked(page, douglass)).toBe(false);
      expect(await checkedCount(page)).toBe(1);
    },
  );
});

describe("aria-disabled tile variant", () => {
  const [truth, douglass] = radioIds("aria-disabled-tile");

  /**
   * Scenario: in the aria-disabled tile group, click the second radio's label.
   * Expected: the shipped first-radio selection stays the only selected option.
   */
  test(
    "[RB-P05] Clicking the label leaves an aria-disabled radio unchanged",
    { tags: ["RB-ARIA-DISABLED"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await clickLabelCenter(page, douglass);
      expect(await isChecked(page, truth)).toBe(true);
      expect(await isChecked(page, douglass)).toBe(false);
      expect(await checkedCount(page)).toBe(1);
    },
  );
});
