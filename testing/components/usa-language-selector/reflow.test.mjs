import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { toggle } from "#components/usa-language-selector/assertions.mjs";
import { expectSelectorFits } from "#components/usa-language-selector/fit.mjs";

/**
 * Scenario: open a list story's list with a click, then check the button and
 * each link.
 * Expected: every label is painted, uncovered, unclipped and inside the
 * viewport, no two overlap, and the page does not scroll horizontally.
 */
async function expectOpenSelectorFits(page, variant) {
  const button = toggle(page);
  if (variant !== "default") await button.click();
  await expectSelectorFits(page, variant);
}

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page, then open the list.
 * Expected: the button and each link keep their text readable, unclipped
 * and apart, without horizontal scrolling.
 */
async function expectTextSpacingFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss("body") });
  await expectOpenSelectorFits(page, variant);
}

describe("default variant", () => {
  test("[LN-R01] Text spacing keeps the button label readable", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectTextSpacingFits(page, "default");
  });

  test("[LN-R02] The button fits at 320px", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLanguageSelector("default");
    await expectOpenSelectorFits(page, "default");
  });
});

describe("three-or-more variant", () => {
  test("[LN-R01] Text spacing keeps the button and every link readable", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectTextSpacingFits(page, "three-or-more");
  });

  test("[LN-R02] The button and open list fit at 320px", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLanguageSelector("three-or-more");
    await expectOpenSelectorFits(page, "three-or-more");
  });
});

describe("unstyled variant", () => {
  test("[LN-R01] Text spacing keeps the button and every link readable", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectTextSpacingFits(page, "unstyled");
  });

  test("[LN-R02] The button and open list fit at 320px", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLanguageSelector("unstyled");
    await expectOpenSelectorFits(page, "unstyled");
  });
});

describe("in-header variant", () => {
  test("[LN-R01] Text spacing keeps the button and every link readable", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectTextSpacingFits(page, "in-header");
  });

  test("[LN-R02] The mobile button and open list fit at 320px", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLanguageSelector("in-header");
    await expectOpenSelectorFits(page, "in-header");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more links keep a fixed 20px height with hidden
   * overflow, then the text spacing check runs.
   * Expected: the check rejects the clipped link text.
   */
  test(
    "[LN-R01] A clipped link fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content:
          ".usa-language__submenu a { height: 20px !important; overflow: hidden !important; }",
      });
      await expect(
        expectTextSpacingFits(page, "three-or-more"),
      ).rejects.toThrow(/Text is clipped by A: العربية/);
    },
  );

  /**
   * Scenario: at 320px, the three-or-more list is 400px wide.
   * Expected: the reflow check rejects the list that runs past the
   * viewport's edge.
   */
  test(
    "[LN-R02] A list wider than the viewport fails the reflow check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await page.setViewportSize(narrowViewport);
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content: ".usa-language__submenu { width: 400px !important; }",
      });
      await expect(
        expectOpenSelectorFits(page, "three-or-more"),
      ).rejects.toThrow(/Text is clipped by BODY: العربية/);
    },
  );

  /**
   * Scenario: at 320px, the unstyled button is held to 30px wide on one line.
   * Expected: the line by line check rejects the text that runs past the
   * button.
   */
  test(
    "[LN-R02] An unstyled button narrower than its text fails the reflow check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await page.setViewportSize(narrowViewport);
      await openLanguageSelector("unstyled");
      await page.addStyleTag({
        content:
          ".usa-language__link { width: 30px !important; white-space: nowrap !important; }",
      });
      await expect(expectOpenSelectorFits(page, "unstyled")).rejects.toThrow(
        /Languages text run 1 runs wider than the label/,
      );
    },
  );
});
