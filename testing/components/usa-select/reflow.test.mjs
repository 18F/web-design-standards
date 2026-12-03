import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { selectLocator } from "#components/usa-select/select.mjs";
import {
  expectLabelAndSelectFit,
  expectOptionTextFits,
} from "#components/usa-select/fit.mjs";

/** The label, the select and the chosen option's text fit. */
async function expectSelectFits(page) {
  await expectLabelAndSelectFit(page);
  await expectOptionTextFits(page);
}

/** Chooses Option C, the last and widest option of the single story. */
const chooseLast = (page) =>
  selectLocator(page).selectOption({ label: "Option C" });

describe("default variant", () => {
  test("[SL-R01] The label, select and chosen option fit at 320px", async ({
    page,
    openSelect,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSelect();
    await chooseLast(page);
    await expectSelectFits(page);
  });

  test("[SL-R03] Text spacing keeps the label and chosen option readable", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await page.addStyleTag({ content: textSpacingCss() });
    await chooseLast(page);
    await expectSelectFits(page);
  });
});

describe("multiple variant", () => {
  /**
   * Scenario: at 320px, measure the label, the list and the text of each
   * option in the list that allows several choices, including "Option C - A
   * longer text option than the select box".
   * Expected: they stay inside the viewport and every option has room for
   * its whole text inside the list. Firefox lays the long option out past
   * the list and the viewport, so the list itself is measured here rather
   * than in a separate check.
   */
  test(
    "[SL-R02] The label, list and each option's whole text fit at 320px",
    { tags: ["SL-LONG-OPTION-CUT"] },
    async ({ page, openSelect }) => {
      await page.setViewportSize(narrowViewport);
      await openSelect("multiple");
      await expectSelectFits(page);
    },
  );

  /**
   * Scenario: apply the text spacing style sheet, then measure the text of
   * each option in the list.
   * Expected: every option has room for its whole text inside the list.
   */
  test(
    "[SL-R03] Text spacing keeps the label and each option readable",
    { tags: ["SL-LONG-OPTION-CUT"] },
    async ({ page, openSelect }) => {
      await openSelect("multiple");
      await page.addStyleTag({ content: textSpacingCss() });
      await expectSelectFits(page);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: the label is held to 4px tall with hidden overflow at 320px.
   * Expected: the fit check rejects the clipped label.
   */
  test(
    "[SL-R01] A clipped label at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.setViewportSize(narrowViewport);
      await openSelect();
      await page.addStyleTag({
        content: ".usa-label { height: 4px; overflow: hidden; }",
      });
      await expect(expectSelectFits(page)).rejects.toThrow(/Text is clipped/);
    },
  );

  /**
   * Scenario: the select is shifted 200px right at 320px.
   * Expected: the fit check rejects the select that ends outside the
   * viewport.
   */
  test(
    "[SL-R01] A select pushed past the right edge at 320px fails the fit check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.setViewportSize(narrowViewport);
      await openSelect();
      await page.addStyleTag({
        content: ".usa-select { position: relative; left: 200px; }",
      });
      await expect(expectSelectFits(page)).rejects.toThrow(
        /select#options.* ends outside the viewport/,
      );
    },
  );

  /**
   * Scenario: the select is held to 60px wide at 320px with Option C chosen.
   * Expected: the fit check rejects the chosen option cut by the narrow
   * select.
   */
  test(
    "[SL-R01] A select too narrow for its chosen option fails the fit check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await page.setViewportSize(narrowViewport);
      await openSelect();
      await page.addStyleTag({
        content: ".usa-select { width: 60px !important; }",
      });
      await chooseLast(page);
      await expect(expectSelectFits(page)).rejects.toThrow(
        /"Option C" needs \d+px and gets \d+px/,
      );
    },
  );

  /**
   * Scenario: with text spacing applied, the label is held to 10px tall with
   * hidden overflow.
   * Expected: the text spacing check rejects the clipped label.
   */
  test(
    "[SL-R03] A fixed-height label fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({ content: textSpacingCss() });
      await page.addStyleTag({
        content:
          "main .usa-label { height: 10px !important; overflow: hidden !important; }",
      });
      await chooseLast(page);
      await expect(expectSelectFits(page)).rejects.toThrow(/Text is clipped/);
    },
  );
});
