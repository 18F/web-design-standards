import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-select/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectLabelAndSelectFit,
  expectOptionTextFits,
} from "#components/usa-select/fit.mjs";
import {
  chosen,
  selectState,
  tabToSelect,
} from "#components/usa-select/select.mjs";
import {
  expectActualZoom,
  openZoomedSelect,
} from "#components/usa-select/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` actual tab zoom,
 * runs `check` with zoom confirmed before and after, and closes the profile.
 * A failure names the zoom it happened at.
 */
async function withZoomedSelect(variant, factor, check) {
  const zoomed = await openZoomedSelect(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await check(zoomed.page);
    await expectActualZoom(zoomed, factor);
  } catch (error) {
    error.message = `At ${factor * 100}% zoom: ${error.message}`;
    throw error;
  } finally {
    await zoomed.close();
  }
}

/** Runs `withZoomedSelect` at each factor in turn. */
async function forEachZoom(variant, factors, check) {
  for (const factor of factors) await withZoomedSelect(variant, factor, check);
}

/** The label, the select and the text of each option shown fit. */
async function expectSelectFits(page) {
  await expectLabelAndSelectFit(page);
  await expectOptionTextFits(page);
}

/**
 * Expects the select to fit, then Tabs to it and types "o", expecting
 * Option A chosen and the select still to fit.
 */
async function expectKeyChoiceKeepsFit(page) {
  await expectSelectFits(page);
  await tabToSelect(page);
  await page.keyboard.press("o");
  expect(await selectState(page)).toEqual(await chosen(page, 1));
  await expectSelectFits(page);
}

/**
 * Expects the list to fit, then Tabs to it and presses ArrowDown and
 * Shift+ArrowDown, expecting the first two options chosen and the list still
 * to fit.
 */
async function expectListChoiceKeepsFit(page) {
  await expectSelectFits(page);
  await tabToSelect(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  expect((await selectState(page)).selected).toEqual([0, 1]);
  await expectSelectFits(page);
}

describe("default variant", () => {
  test("[SL-Z01] The label, select and chosen option fit and keys choose from 125% to 200% zoom", async () => {
    await forEachZoom("default", resizeFactors, expectKeyChoiceKeepsFit);
  });

  /** At 400% the viewport is 320px wide, as in the reflow checks. */
  test("[SL-Z02] The label, select and chosen option fit and keys choose at 400% zoom", async () => {
    await forEachZoom("default", [4], expectKeyChoiceKeepsFit);
  });
});

describe("multiple variant", () => {
  /**
   * Scenario: at each zoom from 125% to 200%, measure the label, the list and
   * each option, then choose two options with keys.
   * Expected: everything fits and every option has room for its whole text,
   * including "Option C - A longer text option than the select box".
   */
  test(
    "[SL-Z01] The label, list and each option fit and keys choose from 125% to 200% zoom",
    { tags: ["SL-LONG-OPTION-CUT"] },
    async () => {
      await forEachZoom("multiple", resizeFactors, expectListChoiceKeepsFit);
    },
  );

  /**
   * Scenario: at 400% zoom, where the viewport is 320px wide, measure the
   * label, the list and each option, then choose two options with keys.
   * Expected: everything fits and every option has room for its whole text,
   * including "Option C - A longer text option than the select box".
   */
  test(
    "[SL-Z02] The label, list and each option fit and keys choose at 400% zoom",
    { tags: ["SL-LONG-OPTION-CUT"] },
    async () => {
      await forEachZoom("multiple", [4], expectListChoiceKeepsFit);
    },
  );
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail at browser zoom and prove the
   * fit check rejects it.
   * Scenario: at 200% zoom the viewport is 640px wide, and the select is
   * fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the select that ends outside the
   * viewport.
   */
  test(
    "[SL-Z01] A select wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedSelect("default", 2, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-select { width: 700px !important; max-width: none !important; }",
        });
        await expect(expectSelectFits(page)).rejects.toThrow(
          /select#options.* ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the label is held to 6px tall with hidden
   * overflow, so it clips its own text.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[SL-Z02] A clipped label at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedSelect("default", 4, async (page) => {
        await page.addStyleTag({
          content: ".usa-label { height: 6px; overflow: hidden; }",
        });
        await expect(expectSelectFits(page)).rejects.toThrow(/Text is clipped/);
      });
    },
  );
});
