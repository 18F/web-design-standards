import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectTextAndFieldsFit } from "#components/usa-character-count/fit.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedCharacterCount,
} from "#components/usa-character-count/zoom.mjs";
import {
  textarea,
  typeOverLimit,
  typeUnderLimit,
} from "#components/usa-character-count/count.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens the default example in a fresh browser profile at `factor` tab zoom
 * and closes it after `run`.
 */
async function withZoomedCharacterCount(factor, run) {
  const zoomed = await openZoomedCharacterCount(server.url, {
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
 * At browser zoom (200%, or 400% for a 320px viewport) the labels, hints and
 * counts stay readable and uncut and both fields fit, first under the limit
 * and again after typing both fields past it, when the count turns bold and
 * gets longer.
 */
async function expectZoomedCountsFit(zoomed, factor) {
  const { page } = zoomed;
  await expectActualZoom(zoomed, factor);
  await typeUnderLimit(page);
  await expectTextAndFieldsFit(page);
  await typeOverLimit(page);
  await expectTextAndFieldsFit(page);
  await expectZoomUnchanged(zoomed, factor);
}

describe("default variant", () => {
  test("[CC-Z01] Text and fields fit under and over the limit at 200% zoom", async () => {
    await withZoomedCharacterCount(2, (zoomed) =>
      expectZoomedCountsFit(zoomed, 2),
    );
  });

  test("[CC-Z02] Text and fields fit under and over the limit at 400% zoom", async () => {
    await withZoomedCharacterCount(4, (zoomed) =>
      expectZoomedCountsFit(zoomed, 4),
    );
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail at browser zoom and prove the
   * fit check rejects it.
   * Scenario: at 200% zoom the viewport is 640px wide, and the textarea is
   * fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the textarea that ends outside the
   * viewport.
   */
  test(
    "[CC-Z01] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedCharacterCount(2, async (zoomed) => {
        await zoomed.page.addStyleTag({
          content: `#${textarea.id} { max-width: none !important; width: 700px !important; }`,
        });
        await expect(expectTextAndFieldsFit(zoomed.page)).rejects.toThrow(
          /with-hint-textarea ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the painted counts are held to 6px tall with hidden
   * overflow, so each clips its own text.
   * Expected: the fit check rejects the clipped count.
   */
  test(
    "[CC-Z02] A clipped count at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedCharacterCount(4, async (zoomed) => {
        await zoomed.page.addStyleTag({
          content:
            ".usa-character-count__status { height: 6px; overflow: hidden; }",
        });
        await expect(expectTextAndFieldsFit(zoomed.page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
