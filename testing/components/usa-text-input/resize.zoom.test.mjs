import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-text-input/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { zoomedCapture } from "#support/pixels.mjs";
import { expectTextAndFieldsFit } from "#components/usa-text-input/fit.mjs";
import {
  errorInput,
  errorTextarea,
  fillFields,
  input,
  textarea,
} from "#components/usa-text-input/fields.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedTextInput,
} from "#components/usa-text-input/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom and closes
 * it after `run`.
 */
async function withZoomedTextInput(variant, factor, run) {
  const zoomed = await openZoomedTextInput(server.url, { variant, factor });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/**
 * At each browser zoom factor, in its own profile, text is typed in both
 * fields. The labels, any error messages and the typed text stay readable
 * and uncut, and both fields fit. At 400% the viewport is 320px wide.
 */
async function expectFitsAtZoom(variant, fields, factors) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedTextInput(variant, factor, async (zoomed) => {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await fillFields(zoomed.page);
        await expectTextAndFieldsFit(zoomed.page, fields, {
          typed: true,
          screenshot: zoomedCapture,
        });
        await expectZoomUnchanged(zoomed, factor);
      }),
    );
}

describe("default variant", () => {
  test("[TI-Z01] Labels, typed text and fields fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("default", [input, textarea], resizeFactors);
  });

  test("[TI-Z02] Labels, typed text and fields fit at 400% zoom", async () => {
    await expectFitsAtZoom("default", [input, textarea], [4]);
  });
});

describe("error variant", () => {
  test("[TI-Z01] Labels, error messages, typed text and fields fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("error", [errorInput, errorTextarea], resizeFactors);
  });

  test("[TI-Z02] Labels, error messages, typed text and fields fit at 400% zoom", async () => {
    await expectFitsAtZoom("error", [errorInput, errorTextarea], [4]);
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
    "[TI-Z01] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedTextInput("default", 2, async ({ page }) => {
        await page.addStyleTag({
          content: `#${textarea.id} { max-width: none !important; width: 700px !important; }`,
        });
        await expect(
          expectTextAndFieldsFit(page, [input, textarea]),
        ).rejects.toThrow(/input-type-textarea ends outside the viewport/);
      });
    },
  );

  /**
   * Scenario: at 200% zoom the typed text is painted transparent, so each
   * field shows no glyph.
   * Expected: the fit check rejects the input whose value paints nothing.
   */
  test(
    "[TI-Z01] Transparent typed text at 200% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedTextInput("default", 2, async ({ page }) => {
        await page.addStyleTag({
          content: ".usa-input, .usa-textarea { color: transparent; }",
        });
        await fillFields(page);
        await expect(
          expectTextAndFieldsFit(page, [input, textarea], {
            typed: true,
            screenshot: zoomedCapture,
          }),
        ).rejects.toThrow("The value must paint pixels");
      });
    },
  );

  /**
   * Scenario: at 400% zoom the error messages are held to 6px tall with
   * hidden overflow, so each clips its own text.
   * Expected: the fit check rejects the clipped message.
   */
  test(
    "[TI-Z02] A clipped error message at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedTextInput("error", 4, async ({ page }) => {
        await page.addStyleTag({
          content:
            ".usa-error-message { display: block; height: 6px; overflow: hidden; }",
        });
        await expect(
          expectTextAndFieldsFit(page, [errorInput, errorTextarea]),
        ).rejects.toThrow(/Text is clipped/);
      });
    },
  );
});
