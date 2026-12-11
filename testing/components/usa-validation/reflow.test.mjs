import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectValidationFits } from "#components/usa-validation/fit.mjs";
import {
  code,
  comment,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

/**
 * Scenario: at 320px wide, measure the example before typing, then type the
 * value that meets every requirement, which marks each item, and measure it
 * again.
 * Expected: both times every part fits without horizontal scrolling.
 */
async function expectNarrowFits(page, openValidation, field) {
  await page.setViewportSize(narrowViewport);
  await openValidation(field.variant);
  await expectValidationFits(page, field);
  await typeValue(page, field, field.met);
  await expectValidationFits(page, field);
}

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page, measure the example, then type the value that
 * meets every requirement and measure it again.
 * Expected: both times every text stays painted, unclipped and apart, and the
 * button's value fits inside the button.
 */
async function expectSpacedFits(page, field) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectValidationFits(page, field);
  await typeValue(page, field, field.met);
  await expectValidationFits(page, field);
}

describe("default variant", () => {
  test("[VL-R01] The form fits at 320px before typing and with every requirement met", async ({
    page,
    openValidation,
  }) => {
    await expectNarrowFits(page, openValidation, code);
  });

  test("[VL-R02] Text spacing keeps every text and the button's value readable", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectSpacedFits(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-R01] The form fits at 320px before typing and with every requirement met", async ({
    page,
    openValidation,
  }) => {
    await expectNarrowFits(page, openValidation, comment);
  });

  test("[VL-R02] Text spacing keeps every text and the button's value readable", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectSpacedFits(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 320px, the code field keeps a minimum width of 400px.
   * Expected: the reflow check rejects the field past the viewport's edge.
   */
  test(
    "[VL-R01] A field wider than the viewport fails the reflow check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await page.setViewportSize(narrowViewport);
      await openValidation("default");
      await page.addStyleTag({
        content: `#${code.id} { min-width: 400px !important; }`,
      });
      await expect(expectValidationFits(page, code)).rejects.toThrow(
        /input#code ends outside the viewport/,
      );
    },
  );

  /**
   * Scenario: at 320px, the code form's submit button is fixed at 40px wide.
   * Expected: the reflow check rejects the button too narrow for its value.
   */
  test(
    "[VL-R01] A submit button narrower than its value fails the reflow check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await page.setViewportSize(narrowViewport);
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-form .usa-button { width: 40px !important; }",
      });
      await expect(expectValidationFits(page, code)).rejects.toThrow(
        /Submit button text needs \d+px but the button holds \d+px/,
      );
    },
  );

  /**
   * Scenario: the code form's submit button is fixed at the width its value
   * takes without text spacing, then the text spacing check runs.
   * Expected: the check rejects the button too narrow for its spaced value.
   */
  test(
    "[VL-R02] A submit button fixed at its unspaced width fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await submitButton(page).evaluate((button) =>
        button.style.setProperty(
          "width",
          `${button.offsetWidth}px`,
          "important",
        ),
      );
      await expect(expectSpacedFits(page, code)).rejects.toThrow(
        /Submit button text needs \d+px but the button holds \d+px/,
      );
    },
  );
});
