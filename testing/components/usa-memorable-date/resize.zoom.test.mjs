import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectTextAndFieldsFit } from "#components/usa-memorable-date/fit.mjs";
import {
  fillDate,
  groupHintId,
  month,
} from "#components/usa-memorable-date/date.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedMemorableDate,
} from "#components/usa-memorable-date/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens the default example in a fresh browser profile at `factor` tab zoom
 * and closes it after `run`.
 */
async function withZoomedMemorableDate(factor, run) {
  const zoomed = await openZoomedMemorableDate(server.url, {
    variant: "default",
    factor,
  });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/**
 * At each browser zoom factor, in its own profile, a date is entered and the
 * legend, group hint and labels stay readable and uncut and the three fields
 * fit, wrapping onto new rows as the viewport narrows. At 400% the viewport
 * is 320px wide.
 */
async function expectFitsAtZoom(factors) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedMemorableDate(factor, async (zoomed) => {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await fillDate(zoomed.page);
        await expectTextAndFieldsFit(zoomed.page);
        await expectZoomUnchanged(zoomed, factor);
      }),
    );
}

describe("default variant", () => {
  test("[MM-Z01] Text and fields fit with a date entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom(resizeFactors);
  });

  test("[MM-Z02] Text and fields fit with a date entered at 400% zoom", async () => {
    await expectFitsAtZoom([4]);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail at browser zoom and prove the
   * fit check rejects it.
   * Scenario: at 200% zoom the viewport is 640px wide, and the month field is
   * fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the field that ends outside the viewport.
   */
  test(
    "[MM-Z01] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedMemorableDate(2, async ({ page }) => {
        await page.addStyleTag({
          content: `#${month.id} { max-width: none !important; width: 700px !important; }`,
        });
        await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
          /select#memorable-date-month .* ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the field row may not wrap, so the day and year run
   * past the right edge of the 320px viewport after the month.
   * Expected: the fit check rejects the year field that ends outside the
   * viewport.
   */
  test(
    "[MM-Z02] A field row that does not wrap at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedMemorableDate(4, async ({ page }) => {
        await page.addStyleTag({
          content: ".usa-memorable-date { flex-wrap: nowrap; }",
        });
        await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
          /input#memorable-date-year ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the inline group hint becomes a block held to 6px
   * tall with hidden overflow, so it clips its own text.
   * Expected: the fit check rejects the clipped hint.
   */
  test(
    "[MM-Z02] A clipped group hint at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedMemorableDate(4, async ({ page }) => {
        await page.addStyleTag({
          content: `#${groupHintId} { display: block; height: 6px; overflow: hidden; }`,
        });
        await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
