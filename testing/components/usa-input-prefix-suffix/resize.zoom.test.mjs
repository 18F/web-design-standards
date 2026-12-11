import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-input-prefix-suffix/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { deviceCapture } from "#support/pixels.mjs";
import {
  card,
  errorCard,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import { expectTextAndFieldFit } from "#components/usa-input-prefix-suffix/fit.mjs";
import { expectAffixClearOfValue } from "#components/usa-input-prefix-suffix/paint.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedInputPrefixSuffix,
} from "#components/usa-input-prefix-suffix/zoom.mjs";

const server = useFixtureServer(startFixtureServer);
const screenshot = deviceCapture;

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom and closes
 * it after `run`.
 */
async function withZoomedInputPrefixSuffix(variant, factor, run) {
  const zoomed = await openZoomedInputPrefixSuffix(server.url, {
    variant,
    factor,
  });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/**
 * At each browser zoom factor, in its own profile, the labels stay readable
 * and uncut, every group, field and suffix fits, and after the first field in
 * `fields` is filled its affix stays clear of the typed text. At 400% the
 * viewport is 320px wide.
 */
async function expectFitsAtZoom(variant, fields, factors) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedInputPrefixSuffix(variant, factor, async (zoomed) => {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await typeValue(zoomed.page, fields[0]);
        await expectTextAndFieldFit(zoomed.page, fields, { screenshot });
        await expectZoomUnchanged(zoomed, factor);
      }),
    );
}

describe("prefix variant", () => {
  test("[PS-Z01] Text, fields and prefix icons fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("prefix", [card, errorCard], resizeFactors);
  });

  test("[PS-Z02] Text, fields and prefix icons fit at 400% zoom", async () => {
    await expectFitsAtZoom("prefix", [card, errorCard], [4]);
  });
});

describe("suffix variant", () => {
  test("[PS-Z01] Text, field and suffix fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("suffix", [weight], resizeFactors);
  });

  test("[PS-Z02] Text, field and suffix fit at 400% zoom", async () => {
    await expectFitsAtZoom("suffix", [weight], [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide, and the weight group
   * is fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the field that ends outside the viewport.
   */
  test(
    "[PS-Z01] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedInputPrefixSuffix("suffix", 2, async ({ page }) => {
        await page.addStyleTag({
          content:
            ".usa-input-group { max-width: none !important; width: 700px !important; }",
        });
        await typeValue(page, weight);
        await expect(
          expectTextAndFieldFit(page, [weight], { screenshot }),
        ).rejects.toThrow(
          /input#example-input-suffix ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 200% zoom the prefix icon is moved 32px to the right, onto
   * the start of the typed card number.
   * Expected: the affix check, reading zoomed pixels, rejects the icon that
   * overprints the typed text.
   */
  test(
    "[PS-Z01] A prefix icon over the typed text at 200% zoom fails the affix check",
    { tags: ["control"] },
    async () => {
      await withZoomedInputPrefixSuffix("prefix", 2, async ({ page }) => {
        await page.addStyleTag({
          content: ".usa-input-prefix { left: 32px; }",
        });
        await typeValue(page, card);
        await expect(
          expectAffixClearOfValue(page, card, { screenshot }),
        ).rejects.toThrow("The prefix icon must paint before the typed text");
      });
    },
  );

  /**
   * Scenario: at 400% zoom the label is held to 6px tall with hidden
   * overflow, so it clips its own text.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[PS-Z02] A clipped label at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedInputPrefixSuffix("suffix", 4, async ({ page }) => {
        await page.addStyleTag({
          content: ".usa-label { height: 6px; overflow: hidden; }",
        });
        await typeValue(page, weight);
        await expect(
          expectTextAndFieldFit(page, [weight], { screenshot }),
        ).rejects.toThrow(/Text is clipped/);
      });
    },
  );
});
