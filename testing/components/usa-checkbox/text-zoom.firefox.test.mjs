import { describe, expect, test } from "vitest";
import { useTextZoomBrowsers } from "#support/text-zoom.mjs";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  expectIndicatorsClearOfText,
  expectTextBlocksFit,
} from "#components/usa-checkbox/fit.mjs";
import { showError } from "#support/forms.mjs";

/**
 * Firefox at the default text size and at 200% text-only zoom. At 200% the
 * legend, labels, hint and visible error must fit without clipping, overlap
 * or horizontal scrolling, and keyboard selection must still work.
 */
const { openUnzoomed, openZoomed } = useTextZoomBrowsers(startFixtureServer);

/**
 * Opens a variant with `open`, one of the text zoom browsers' openers, and
 * closes its context after `run`.
 */
async function withCheckbox(open, variant, run) {
  const { page, close } = await open(variant);
  try {
    return await run(page);
  } finally {
    await close();
  }
}

const textMetrics = (page) =>
  page.evaluate(() => {
    const size = (selector) => {
      const element = document.querySelector(selector);
      return element
        ? Number.parseFloat(getComputedStyle(element).fontSize)
        : null;
    };
    return {
      width: window.innerWidth,
      dpr: window.devicePixelRatio,
      root: size("html"),
      legend: size("#checkbox-example legend"),
      label: size("#checkbox-example .usa-checkbox__label"),
      hint: size("#checkbox-hint"),
      error: size("#checkbox-error"),
    };
  });

/**
 * Text sizes are twice the unzoomed Firefox sizes; viewport and pixel ratio
 * are unchanged, so this is text zoom rather than full-page zoom.
 */
async function expectDoubledText(page, variant) {
  const baseline = await withCheckbox(openUnzoomed, variant, textMetrics);
  const current = await textMetrics(page);
  expect(baseline.root).toBe(16);
  expect(current.width).toBe(baseline.width);
  expect(current.dpr).toBe(baseline.dpr);
  let compared = 0;
  for (const key of ["root", "legend", "label", "hint", "error"]) {
    if (baseline[key] === null) continue;
    compared += 1;
    expect(current[key] / baseline[key], key).toBeGreaterThanOrEqual(1.99);
  }
  expect(compared).toBeGreaterThanOrEqual(3);
}

/**
 * Tabs through each enabled checkbox, toggles it with Space and expects the
 * text blocks to still fit after every change.
 */
async function expectKeyboardSelectionKeepsTextFit(page, count) {
  await page.locator("#before-checkbox").focus();
  const inputs = page.locator(
    '#checkbox-example input[type="checkbox"]:not(:disabled)',
  );
  expect(await inputs.count()).toBe(3);
  for (const input of await inputs.all()) {
    await page.keyboard.press("Tab");
    expect(await isFocused(input)).toBe(true);
    const before = await input.isChecked();
    await page.keyboard.press("Space");
    expect(await input.isChecked()).toBe(!before);
    await expectTextBlocksFit(page, count);
  }
}

describe("default variant", () => {
  test("[CB-Z03] Legend and labels fit and keyboard selection works at 200% text-only zoom", async () => {
    await withCheckbox(openZoomed, "default", async (page) => {
      await expectDoubledText(page, "default");
      await expectTextBlocksFit(page, 5);
      await expectIndicatorsClearOfText(page);
      await expectKeyboardSelectionKeepsTextFit(page, 5);
    });
  });
});

describe("tile variant", () => {
  test("[CB-Z03] Legend and labels fit and keyboard selection works at 200% text-only zoom", async () => {
    await withCheckbox(openZoomed, "tile", async (page) => {
      await expectDoubledText(page, "tile");
      await expectTextBlocksFit(page, 5);
      await expectIndicatorsClearOfText(page);
      await expectKeyboardSelectionKeepsTextFit(page, 5);
    });
  });
});

describe("aria-disabled tile variant", () => {
  test("[CB-Z03] Legend and labels fit at 200% text-only zoom", async () => {
    await withCheckbox(openZoomed, "aria-disabled-tile", async (page) => {
      await expectDoubledText(page, "aria-disabled-tile");
      await expectTextBlocksFit(page, 5);
      await expectIndicatorsClearOfText(page);
    });
  });
});

describe("consumer hint example", () => {
  test("[CB-Z03] Legend, labels and hint fit and keyboard selection works at 200% text-only zoom", async () => {
    await withCheckbox(openZoomed, "hint", async (page) => {
      await expectDoubledText(page, "hint");
      await expectTextBlocksFit(page, 6);
      await expectIndicatorsClearOfText(page);
      await expectKeyboardSelectionKeepsTextFit(page, 6);
    });
  });
});

describe("consumer validation example", () => {
  test("[CB-Z03] Legend, labels, hint and error fit at 200% text-only zoom", async () => {
    await withCheckbox(openZoomed, "validation", async (page) => {
      await showError(page, "checkbox");
      await expectDoubledText(page, "validation");
      await expectTextBlocksFit(page, 7);
      await expectIndicatorsClearOfText(page);
    });
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 200% text-only zoom, give every label a 22px height with
   * hidden overflow.
   * Expected: the text fit check reports clipped text.
   */
  test(
    "[CB-Z03] A fixed-height label at 200% text-only zoom fails the text fit check",
    { tags: ["control"] },
    async () => {
      await withCheckbox(openZoomed, "default", async (page) => {
        await page.addStyleTag({
          content:
            "#checkbox-example .usa-checkbox__label{height:22px;overflow:hidden}",
        });
        await expect(expectTextBlocksFit(page, 5)).rejects.toThrow(/clipped/);
      });
    },
  );
});
