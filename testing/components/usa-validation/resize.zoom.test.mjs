import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectValidationFits } from "#components/usa-validation/fit.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedValidation,
} from "#components/usa-validation/zoom.mjs";
import {
  code,
  comment,
  expectSubmissions,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `field`'s story in a fresh browser profile at `factor` tab zoom,
 * runs `run` and closes it. Failures name the zoom level.
 */
async function withZoomedValidation(field, factor, run) {
  const zoomed = await openZoomedValidation(server.url, {
    variant: field.variant,
    factor,
  });
  try {
    await run(zoomed);
  } catch (error) {
    error.message = `${factor * 100}%: ${error.message}`;
    throw error;
  } finally {
    await zoomed.close();
  }
}

/**
 * Scenario: at browser zoom, measure the example, Tab to the field, type the
 * value that meets every requirement, measure it again, then Tab to the
 * submit button and press Enter.
 * Expected: both times every part fits without clipping or horizontal
 * scrolling, and Enter submits the value once.
 */
async function expectUsableZoomed(page, field) {
  await expectValidationFits(page, field);
  await typeValue(page, field, field.met);
  await expectValidationFits(page, field);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submitButton(page)),
    "The submit button must have focus after Tab from the field",
  ).toBe(true);
  await page.keyboard.press("Enter");
  await nextFrames(page);
  await expectSubmissions(
    page,
    [[[field.id, field.met]]],
    "Submissions after Enter",
  );
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtFactors(field, factors) {
  for (const factor of factors)
    await withZoomedValidation(field, factor, async (zoomed) => {
      const current = await expectActualZoom(zoomed, factor);
      if (factor === 4)
        expect(current.width, "Zoomed viewport width").toBe(320);
      await expectUsableZoomed(zoomed.page, field);
      await expectZoomUnchanged(zoomed, factor);
    });
}

describe("default variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the form fits before and after typing and submits once from
   * the keyboard.
   */
  test("[VL-Z01] The form fits and submits by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtFactors(code, resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the form fits before and after typing and submits once from
   * the keyboard.
   */
  test("[VL-Z02] The form fits and submits by keyboard at 400% zoom", async () => {
    await expectUsableAtFactors(code, [4]);
  });
});

describe("textarea variant", () => {
  test("[VL-Z01] The form fits and submits by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtFactors(comment, resizeFactors);
  });

  test("[VL-Z02] The form fits and submits by keyboard at 400% zoom", async () => {
    await expectUsableAtFactors(comment, [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide, and the code field is
   * fixed at 700px.
   * Expected: the fit check rejects the field that ends outside the viewport.
   */
  test(
    "[VL-Z01] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedValidation(code, 2, async (zoomed) => {
        await expectActualZoom(zoomed, 2);
        await zoomed.page.addStyleTag({
          content: `#${code.id} { max-width: none !important; width: 700px !important; }`,
        });
        await expect(expectUsableZoomed(zoomed.page, code)).rejects.toThrow(
          /input#code ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the code form's requirement items are held to 6px
   * tall with hidden overflow.
   * Expected: the fit check rejects the clipped requirement text.
   */
  test(
    "[VL-Z02] A form with clipped requirement items at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedValidation(code, 4, async (zoomed) => {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content:
            ".usa-checklist__item { height: 6px !important; overflow: hidden !important; }",
        });
        await expect(expectUsableZoomed(zoomed.page, code)).rejects.toThrow(
          /Text is clipped by LI: Use at least one uppercase character/,
        );
      });
    },
  );
});
