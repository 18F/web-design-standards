import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  defaultIds,
  isChecked,
  tileIds,
} from "#components/usa-checkbox/example.mjs";

async function labelCenter(page, id) {
  const box = await page.locator(`label[for="${id}"]`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The three enabled labels, measured against every label and button. */
async function expectLabelTargetsMeetMinimumSize(page) {
  const labels = await expectTargetSizeMinimum(
    page.locator(".usa-checkbox__label"),
    { others: page.locator(".usa-checkbox__label, button"), minimumCount: 3 },
  );
  expect(labels).toHaveLength(3);
}

describe("default variant", () => {
  const { truth, douglass, washington, carver } = defaultIds;

  test("[CB-P01] Label targets are at least 24px or spaced apart", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectLabelTargetsMeetMinimumSize(page);
  });

  test("[CB-P02] Clicking a label toggles only its associated checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await isChecked(page, truth)).toBe(true);
    expect(await isChecked(page, washington)).toBe(false);
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, douglass)).toBe(false);
  });

  test("[CB-P03] A natively disabled checkbox cannot be changed through its label", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    expect(await page.locator(`#${carver}`).isDisabled()).toBe(true);
    const { x, y } = await labelCenter(page, carver);
    await page.mouse.click(x, y);
    expect(await isChecked(page, carver)).toBe(false);
  });

  test("[CB-P04] Pressing then moving off the label cancels pointer activation", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    const { x, y } = await labelCenter(page, douglass);
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect(await isChecked(page, douglass)).toBe(false);
    await page.mouse.move(1, 1);
    await page.mouse.up();
    expect(await isChecked(page, douglass)).toBe(false);
  });
});

describe("tile variant", () => {
  const { truth, douglass, washington, carver } = tileIds;

  test("[CB-P01] Label targets are at least 24px or spaced apart", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectLabelTargetsMeetMinimumSize(page);
  });

  test("[CB-P02] Clicking a label toggles only its associated checkbox", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, douglass)).toBe(true);
    expect(await isChecked(page, truth)).toBe(true);
    expect(await isChecked(page, washington)).toBe(false);
    await page.locator(`label[for="${douglass}"]`).click();
    expect(await isChecked(page, douglass)).toBe(false);
  });

  test("[CB-P03] A natively disabled checkbox cannot be changed through its label", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    expect(await page.locator(`#${carver}`).isDisabled()).toBe(true);
    const { x, y } = await labelCenter(page, carver);
    await page.mouse.click(x, y);
    expect(await isChecked(page, carver)).toBe(false);
  });

  test("[CB-P04] Pressing then moving off the label cancels pointer activation", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    const { x, y } = await labelCenter(page, douglass);
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect(await isChecked(page, douglass)).toBe(false);
    await page.mouse.move(1, 1);
    await page.mouse.up();
    expect(await isChecked(page, douglass)).toBe(false);
  });
});

describe("aria-disabled variant", () => {
  const { douglass } = defaultIds;

  /**
   * Scenario: click the label of the aria-disabled default checkbox.
   * Expected: the checkbox stays unchecked.
   */
  test(
    "[CB-P05] Clicking the label leaves an aria-disabled checkbox unchanged",
    { tags: ["CB-ARIA-DISABLED"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled");
      // Click the label by coordinates: Playwright considers its aria-disabled
      // associated input disabled and would otherwise prevent the user action.
      const { x, y } = await labelCenter(page, douglass);
      expect(await isChecked(page, douglass)).toBe(false);
      await page.mouse.click(x, y);
      expect(await isChecked(page, douglass)).toBe(false);
    },
  );
});

describe("aria-disabled tile variant", () => {
  const { douglass } = tileIds;

  /**
   * Scenario: click the label of the aria-disabled tile checkbox.
   * Expected: the checkbox stays unchecked.
   */
  test(
    "[CB-P05] Clicking the label leaves an aria-disabled checkbox unchanged",
    { tags: ["CB-ARIA-DISABLED"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled-tile");
      // Click the label by coordinates: Playwright considers its aria-disabled
      // associated input disabled and would otherwise prevent the user action.
      const { x, y } = await labelCenter(page, douglass);
      expect(await isChecked(page, douglass)).toBe(false);
      await page.mouse.click(x, y);
      expect(await isChecked(page, douglass)).toBe(false);
    },
  );
});
