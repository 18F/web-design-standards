import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused } from "#support/focus.mjs";
import { showError } from "#support/forms.mjs";
import {
  expectCheckboxLabelsFit,
  expectIndicatorsClearOfText,
  expectTextBlocksFit,
} from "#components/usa-checkbox/fit.mjs";
import {
  expectActualZoom,
  openZoomedCheckbox,
} from "#components/usa-checkbox/zoom.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";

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
async function withZoomedCheckbox(variant, factor, check) {
  const zoomed = await openZoomedCheckbox(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await check(zoomed.page);
    await expectActualZoom(zoomed, factor);
  } finally {
    await zoomed.close();
  }
}

/** Runs `withZoomedCheckbox` at each factor and names the factor on failure. */
async function forEachZoom(variant, factors, check) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedCheckbox(variant, factor, check),
    );
}

/**
 * Tabs through each enabled checkbox, toggles it with Space, and expects the
 * labels to still fit after every change before Tab leaves the group.
 */
async function expectKeyboardSelectionKeepsLabelsFit(page) {
  await expectCheckboxLabelsFit(page);
  await page.locator("#before-checkbox").focus();
  const inputs = page.locator('input[type="checkbox"]:not(:disabled)');
  expect(await inputs.count()).toBe(3);
  for (const input of await inputs.all()) {
    await page.keyboard.press("Tab");
    expect(await isFocused(input)).toBe(true);
    const before = await input.isChecked();
    await page.keyboard.press("Space");
    expect(await input.isChecked()).toBe(!before);
    await expectCheckboxLabelsFit(page);
  }
  await page.keyboard.press("Tab");
  expect(await isFocused(page.locator("#after-checkbox"))).toBe(true);
}

/**
 * The legend, hint and visible error, which the label checks leave out, fit
 * together with the labels, and no indicator covers its label text. `count`
 * is the number of text blocks the example shows.
 */
async function expectZoomedTextFits(page, count) {
  await expectTextBlocksFit(page, count);
  await expectIndicatorsClearOfText(page);
}

describe("default variant", () => {
  test("[CB-Z01] Labels fit and keyboard selection works from 125% to 200% zoom", async () => {
    await forEachZoom(
      "default",
      resizeFactors,
      expectKeyboardSelectionKeepsLabelsFit,
    );
  });

  test("[CB-Z02] Labels fit and keyboard selection works at 400% zoom", async () => {
    await forEachZoom("default", [4], expectKeyboardSelectionKeepsLabelsFit);
  });
});

describe("tile variant", () => {
  test("[CB-Z01] Labels fit and keyboard selection works from 125% to 200% zoom", async () => {
    await forEachZoom(
      "tile",
      resizeFactors,
      expectKeyboardSelectionKeepsLabelsFit,
    );
  });

  test("[CB-Z02] Labels fit and keyboard selection works at 400% zoom", async () => {
    await forEachZoom("tile", [4], expectKeyboardSelectionKeepsLabelsFit);
  });
});

describe("consumer hint example", () => {
  test("[CB-Z01] Legend, labels and hint fit at 200% zoom", async () => {
    await forEachZoom("hint", [2], (page) => expectZoomedTextFits(page, 6));
  });

  test("[CB-Z02] Legend, labels and hint fit at 400% zoom", async () => {
    await forEachZoom("hint", [4], (page) => expectZoomedTextFits(page, 6));
  });
});

describe("consumer validation example", () => {
  test("[CB-Z01] Legend, labels, hint and error fit at 200% zoom", async () => {
    await forEachZoom("validation", [2], async (page) => {
      await showError(page, "checkbox");
      await expectZoomedTextFits(page, 7);
    });
  });

  test("[CB-Z02] Legend, labels, hint and error fit at 400% zoom", async () => {
    await forEachZoom("validation", [4], async (page) => {
      await showError(page, "checkbox");
      await expectZoomedTextFits(page, 7);
    });
  });
});

describe("aria-disabled variant", () => {
  test("[CB-Z01] Legend and labels fit at 200% zoom", async () => {
    await forEachZoom("aria-disabled", [2], (page) =>
      expectZoomedTextFits(page, 5),
    );
  });

  test("[CB-Z02] Legend and labels fit at 400% zoom", async () => {
    await forEachZoom("aria-disabled", [4], (page) =>
      expectZoomedTextFits(page, 5),
    );
  });
});

describe("aria-disabled tile variant", () => {
  test("[CB-Z01] Legend and labels fit at 200% zoom", async () => {
    await forEachZoom("aria-disabled-tile", [2], (page) =>
      expectZoomedTextFits(page, 5),
    );
  });

  test("[CB-Z02] Legend and labels fit at 400% zoom", async () => {
    await forEachZoom("aria-disabled-tile", [4], (page) =>
      expectZoomedTextFits(page, 5),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 400% zoom the viewport is 320px wide; give the hint
   * example's legend a 600px minimum width.
   * Expected: the text fit check reports horizontal scrolling or text outside
   * the viewport.
   */
  test(
    "[CB-Z02] A legend wider than the zoomed viewport fails the text fit check",
    { tags: ["control"] },
    async () => {
      await forEachZoom("hint", [4], async (page) => {
        await page.addStyleTag({
          content: "#checkbox-example legend{min-width:600px}",
        });
        await expect(expectTextBlocksFit(page, 6)).rejects.toThrow(
          /horizontal scrolling|outside/,
        );
      });
    },
  );
});
