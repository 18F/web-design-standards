import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused, pressTimes } from "#support/focus.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectRadioLabelsFit,
  expectTextBlocksFit,
} from "#components/usa-radio/fit.mjs";
import {
  expectActualZoom,
  openZoomedRadio,
} from "#components/usa-radio/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/** Runs one row of a table and names the row in any failure. */
async function forRow(label, check) {
  try {
    await check();
  } catch (error) {
    error.message = `${label}: ${error.message}`;
    throw error;
  }
}

/**
 * Opens a variant in a fresh browser profile at `factor` actual tab zoom, runs
 * `check` with zoom confirmed before and after, and closes the profile.
 */
async function withZoomedRadio(variant, factor, check) {
  const zoomed = await openZoomedRadio(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await check(zoomed.page);
    await expectActualZoom(zoomed, factor);
  } finally {
    await zoomed.close();
  }
}

/** Runs `withZoomedRadio` at each factor and names the factor on failure. */
async function forEachZoom(variant, factors, check) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedRadio(variant, factor, check),
    );
}

/**
 * Expects the labels to fit, then Tabs into the group, selects the second
 * radio with ArrowDown and Tabs out, expecting the labels to still fit.
 */
async function expectKeyboardSelectionKeepsLabelsFit(page) {
  await expectRadioLabelsFit(page);
  await page.locator("#before-radio").focus();
  await page.keyboard.press("Tab");
  const inputs = page.locator('input[type="radio"]:not(:disabled)');
  expect(await inputs.count()).toBe(3);
  const first = inputs.nth(0);
  const second = inputs.nth(1);
  expect(await isFocused(first)).toBe(true);
  expect(await first.isChecked()).toBe(true);
  await page.keyboard.press("ArrowDown");
  expect(await isFocused(second)).toBe(true);
  expect(await second.isChecked()).toBe(true);
  await expectRadioLabelsFit(page);
  await page.keyboard.press("Tab");
  expect(await isFocused(page.locator("#after-radio"))).toBe(true);
}

/**
 * Submits the consumer validation example empty with the keyboard, expects the
 * legend, hint, error and labels to fit, then corrects the error with Space.
 */
async function expectErrorFitsAndCorrects(page) {
  const submit = page.locator('button[type="submit"]');
  await pressTimes(page, "Tab", 3);
  expect(await isFocused(submit)).toBe(true);
  await page.keyboard.press("Space");
  const error = page.locator("#radio-error");
  expect(await error.isVisible()).toBe(true);
  await expectTextBlocksFit(page, 7);
  const first = page.locator("#historical-truth");
  expect(await isFocused(first)).toBe(true);
  await page.keyboard.press("Space");
  expect(await first.isChecked()).toBe(true);
  expect(await error.isVisible()).toBe(false);
  await expectRadioLabelsFit(page);
}

describe("default variant", () => {
  test("[RB-Z01] Labels fit and keyboard selection works from 125% to 200% zoom", async () => {
    await forEachZoom(
      "default",
      resizeFactors,
      expectKeyboardSelectionKeepsLabelsFit,
    );
  });

  test("[RB-Z02] Labels fit and keyboard selection works at 400% zoom", async () => {
    await forEachZoom("default", [4], expectKeyboardSelectionKeepsLabelsFit);
  });
});

describe("tile variant", () => {
  test("[RB-Z01] Labels fit and keyboard selection works from 125% to 200% zoom", async () => {
    await forEachZoom(
      "tile",
      resizeFactors,
      expectKeyboardSelectionKeepsLabelsFit,
    );
  });

  test("[RB-Z02] Labels fit and keyboard selection works at 400% zoom", async () => {
    await forEachZoom("tile", [4], expectKeyboardSelectionKeepsLabelsFit);
  });
});

describe("consumer validation example", () => {
  test("[RB-Z01] Legend, labels, hint and error fit and the error is correctable at 200% zoom", async () => {
    await forEachZoom("validation", [2], expectErrorFitsAndCorrects);
  });

  test("[RB-Z02] Legend, labels, hint and error fit and the error is correctable at 400% zoom", async () => {
    await forEachZoom("validation", [4], expectErrorFitsAndCorrects);
  });
});
