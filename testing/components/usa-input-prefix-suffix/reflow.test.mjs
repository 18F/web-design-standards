import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  card,
  errorCard,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import { expectTextAndFieldFit } from "#components/usa-input-prefix-suffix/fit.mjs";

describe("prefix variant", () => {
  test("[PS-R01] Text, fields and prefix icons fit at 320px", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openInputPrefixSuffix("prefix");
    await typeValue(page, card);
    await expectTextAndFieldFit(page, [card, errorCard]);
  });

  test("[PS-R02] Text spacing keeps text readable and the prefix icon clear of the typed text", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await page.addStyleTag({ content: textSpacingCss() });
    await typeValue(page, card);
    await expectTextAndFieldFit(page, [card, errorCard]);
  });
});

describe("suffix variant", () => {
  test("[PS-R01] Text, field and suffix fit at 320px", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openInputPrefixSuffix("suffix");
    await typeValue(page, weight);
    await expectTextAndFieldFit(page, [weight]);
  });

  test("[PS-R02] Text spacing keeps text readable and the suffix clear of the typed text", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await page.addStyleTag({ content: textSpacingCss() });
    await typeValue(page, weight);
    await expectTextAndFieldFit(page, [weight]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the label is held to 4px tall with hidden overflow at 320px.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[PS-R01] A clipped label at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await page.setViewportSize(narrowViewport);
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: ".usa-label { height: 4px; overflow: hidden; }",
      });
      await typeValue(page, weight);
      await expect(expectTextAndFieldFit(page, [weight])).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  /**
   * Scenario: the labels are shifted 200px right at 320px. The body's
   * `overflow-x: hidden` cuts them off at the right edge instead of letting
   * the page scroll to them.
   * Expected: the fit check rejects the label that ends outside the
   * viewport.
   */
  test(
    "[PS-R01] A label pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await page.setViewportSize(narrowViewport);
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({
        content: ".usa-label { position: relative; left: 200px; }",
      });
      await typeValue(page, card);
      await expect(
        expectTextAndFieldFit(page, [card, errorCard]),
      ).rejects.toThrow(/ends outside the viewport/);
    },
  );

  /**
   * Scenario: with text spacing applied, the label is held to 10px tall with
   * hidden overflow.
   * Expected: the text spacing check rejects the clipped label.
   */
  test(
    "[PS-R02] A fixed-height label fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          "main .usa-label { height: 10px !important; overflow: hidden !important; }",
      });
      await typeValue(page, weight);
      await expect(expectTextAndFieldFit(page, [weight])).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  /**
   * Scenario: with text spacing applied, the prefix icon is moved 32px to
   * the right, onto the start of the typed card number.
   * Expected: the text spacing check rejects a prefix icon that overprints
   * the typed text.
   */
  test(
    "[PS-R02] A prefix icon over the typed text fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content: "main .usa-input-prefix { left: 32px; }",
      });
      await typeValue(page, card);
      await expect(
        expectTextAndFieldFit(page, [card, errorCard]),
      ).rejects.toThrow("The prefix icon must paint before the typed text");
    },
  );
});
