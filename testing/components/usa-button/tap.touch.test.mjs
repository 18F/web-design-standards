import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-button/fixture.mjs";
import { records } from "#components/usa-button/activation.mjs";
import { expectButtonsFit } from "#components/usa-button/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

const enabledButtons = (page) =>
  page.locator('.usa-button:not(:disabled):not([aria-disabled="true"])');

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each enabled button in turn.
 * Expected: the buttons fit the narrow viewport, and each tap lands on the
 * tapped button and activates it exactly once. In a form, each tap submits
 * once with the tapped button as the submitter.
 */
async function expectEachTapActivatesOnce(page) {
  await expectButtonsFit(page);
  const touches = await recordTouches(page, {
    within: ".usa-button",
    describe: "text",
  });
  const buttons = await enabledButtons(page).all();
  expect(buttons.length).toBeGreaterThan(0);
  const labels = [];
  for (const button of buttons) {
    labels.push((await button.textContent()).trim());
    await button.tap();
  }
  expect(await touches.events()).toMatchObject(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await records.clicks(page)).toEqual(labels);
  const isForm = await page.locator("#button-form").count();
  expect(await records.submissions(page)).toEqual(isForm ? labels : []);
}

/**
 * Scenario: a trusted tap on each native disabled button.
 * Expected: the touch lands on the disabled button, and nothing is clicked
 * or submitted.
 */
async function expectDisabledTapsDoNothing(page) {
  const touches = await recordTouches(page, {
    within: ".usa-button",
    describe: "text",
  });
  const disabled = await page.locator(".usa-button:disabled").all();
  expect(disabled.length).toBeGreaterThan(0);
  const labels = [];
  for (const button of disabled) {
    labels.push((await button.textContent()).trim());
    await button.tap({ force: true });
  }
  expect(await touches.events()).toMatchObject(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await records.clicks(page)).toEqual([]);
  expect(await records.submissions(page)).toEqual([]);
}

describe("default variant", () => {
  test("[BT-T01] A single-finger tap activates each enabled button once", async () => {
    await withDevicePage("default", expectEachTapActivatesOnce);
  });
});

describe("big variant", () => {
  test("[BT-T01] A single-finger tap activates each enabled button once", async () => {
    await withDevicePage("big", expectEachTapActivatesOnce);
  });
});

describe("unstyled variant", () => {
  test("[BT-T01] A single-finger tap activates each enabled button once", async () => {
    await withDevicePage("unstyled", expectEachTapActivatesOnce);
  });
});

describe("links variant", () => {
  test("[BT-T01] A single-finger tap activates each enabled link once", async () => {
    await withDevicePage("links", expectEachTapActivatesOnce);
  });
});

describe("consumer form example", () => {
  test("[BT-T01] A single-finger tap submits the form once per enabled button", async () => {
    await withDevicePage("form", expectEachTapActivatesOnce);
  });

  test("[BT-T01] A tap on a disabled button submits nothing", async () => {
    await withDevicePage("form", expectDisabledTapsDoNothing);
  });
});
