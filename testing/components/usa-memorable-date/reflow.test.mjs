import { describe } from "vitest";
import { test, expect } from "#components/usa-memorable-date/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { fillDate, groupHintId } from "#components/usa-memorable-date/date.mjs";
import { expectTextAndFieldsFit } from "#components/usa-memorable-date/fit.mjs";

describe("default variant", () => {
  test("[MM-R01] Text and fields fit at 320px with a date entered", async ({
    page,
    openMemorableDate,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openMemorableDate("default");
    await fillDate(page);
    await expectTextAndFieldsFit(page);
  });

  test("[MM-R02] Text spacing keeps text and fields fully visible with a date entered", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await fillDate(page);
    await expectTextAndFieldsFit(page);
  });
});

describe("disabled variant", () => {
  test("[MM-R01] Text and fields fit at 320px", async ({
    page,
    openMemorableDate,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openMemorableDate("disabled");
    await expectTextAndFieldsFit(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the field row may not wrap at 320px, so the day and year run
   * past the right edge after the 240px month.
   * Expected: the fit check rejects the year field that ends outside the
   * viewport.
   */
  test(
    "[MM-R01] A field row that does not wrap at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await page.setViewportSize(narrowViewport);
      await openMemorableDate("default");
      await page.addStyleTag({
        content: ".usa-memorable-date { flex-wrap: nowrap; }",
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /input#memorable-date-year ends outside the viewport/,
      );
    },
  );

  /**
   * Scenario: the inline group hint becomes a block held to 4px tall with
   * hidden overflow at 320px.
   * Expected: the fit check rejects the clipped hint.
   */
  test(
    "[MM-R01] A clipped group hint at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await page.setViewportSize(narrowViewport);
      await openMemorableDate("default");
      await page.addStyleTag({
        content: `#${groupHintId} { display: block; height: 4px; overflow: hidden; }`,
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );

  /**
   * Scenario: the group hint is shifted 200px right at 320px. The body's
   * `overflow-x: hidden` cuts the shifted hint off at the right edge instead
   * of letting the page scroll to it.
   * Expected: the fit check rejects the hint that ends outside the viewport.
   */
  test(
    "[MM-R01] A group hint pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await page.setViewportSize(narrowViewport);
      await openMemorableDate("default");
      await page.addStyleTag({
        content: `#${groupHintId} { position: relative; left: 200px; }`,
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /ends outside the viewport/,
      );
    },
  );

  /**
   * Scenario: with text spacing applied, the inline group hint becomes a
   * block held to 10px tall with hidden overflow.
   * Expected: the text spacing check rejects the clipped hint.
   */
  test(
    "[MM-R02] A fixed-height group hint fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate("default");
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content: `main #${groupHintId} { display: block; height: 10px !important; overflow: hidden !important; }`,
      });
      await expect(expectTextAndFieldsFit(page)).rejects.toThrow(
        /Text is clipped/,
      );
    },
  );
});
