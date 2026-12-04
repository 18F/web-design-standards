import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  typeOverLimit,
  typeUnderLimit,
} from "#components/usa-character-count/count.mjs";
import { expectTextAndFieldsFit } from "#components/usa-character-count/fit.mjs";

describe("default variant", () => {
  test("[CC-R01] Text and fields fit at 320px under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCharacterCount();
    await typeUnderLimit(page);
    await expectTextAndFieldsFit(page);
  });

  test("[CC-R01] Text and fields fit at 320px over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openCharacterCount();
    await typeOverLimit(page);
    await expectTextAndFieldsFit(page);
  });

  /**
   * Scenario: the painted counts are held to 4px tall with hidden overflow at
   * 320px.
   * Expected: the fit check rejects the clipped count.
   */
  test(
    "[CC-R01] A clipped count at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await page.setViewportSize(narrowViewport);
      await openCharacterCount();
      await page.addStyleTag({
        content:
          ".usa-character-count__status { height: 4px; overflow: hidden; }",
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  /**
   * Scenario: the hints are shifted 200px right at 320px. The body's
   * `overflow-x: hidden` cuts the shifted hint off at the right edge instead
   * of letting the page scroll to it.
   * Expected: the fit check rejects the hint that ends outside the viewport.
   */
  test(
    "[CC-R01] A hint pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await page.setViewportSize(narrowViewport);
      await openCharacterCount();
      await page.addStyleTag({
        content: ".usa-hint { position: relative; left: 200px; }",
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /ends outside the viewport/,
      );
    },
  );

  test("[CC-R02] Text spacing keeps text and fields fully visible under the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await page.addStyleTag({ content: textSpacingCss() });
    await typeUnderLimit(page);
    await expectTextAndFieldsFit(page);
  });

  test("[CC-R02] Text spacing keeps text and fields fully visible over the limit", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await page.addStyleTag({ content: textSpacingCss() });
    await typeOverLimit(page);
    await expectTextAndFieldsFit(page);
  });

  /**
   * Scenario: with text spacing applied, the hints are held to 10px tall with
   * hidden overflow.
   * Expected: the text spacing check rejects the clipped hint.
   */
  test(
    "[CC-R02] A fixed-height hint fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          "main .usa-hint { height: 10px !important; overflow: hidden !important; }",
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );
});
