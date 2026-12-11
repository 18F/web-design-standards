import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { resizeFooter } from "#components/usa-footer/footer.mjs";
import {
  expectFooterFits,
  expectMobileBigFooterFits,
  textBlockCounts,
} from "#components/usa-footer/fit.mjs";

/**
 * Scenario: at 320px, measure every shown text block and social link, and on
 * the big footer open each section in turn.
 * Expected: all text wraps inside the viewport without clipping or overlap,
 * and the page does not scroll horizontally.
 */
async function expectFooterReflows(page, variant) {
  await resizeFooter(page, narrowViewport);
  if (variant === "big") await expectMobileBigFooterFits(page);
  else await expectFooterFits(page, textBlockCounts[variant]);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * footer, then measure it at 1280px and at 320px.
 * Expected: text stays inside its block and the viewport without clipping or
 * overlap in both layouts.
 */
async function expectTextSpacingKeepsFooterReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss(".usa-footer") });
  await resizeFooter(page, desktopContext.viewport);
  await expectFooterFits(page, textBlockCounts[variant]);
  await expectFooterReflows(page, variant);
}

describe("default variant", () => {
  test("[FT-R01] Footer content wraps inside the viewport at 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectFooterReflows(page, "default");
  });

  test("[FT-R02] Text spacing keeps footer text readable at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectTextSpacingKeepsFooterReadable(page, "default");
  });
});

describe("big variant", () => {
  test("[FT-R01] Footer content wraps inside the viewport at 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectFooterReflows(page, "big");
  });

  test("[FT-R02] Text spacing keeps footer text readable at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectTextSpacingKeepsFooterReadable(page, "big");
  });
});

describe("slim variant", () => {
  test("[FT-R01] Footer content wraps inside the viewport at 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectFooterReflows(page, "slim");
  });

  test("[FT-R02] Text spacing keeps footer text readable at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectTextSpacingKeepsFooterReadable(page, "slim");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: keep the big footer's secondary links on one line, then open
   * each section at 320px and run the reflow check.
   * Expected: the check rejects the long link text outside the viewport.
   */
  test("[FT-R01] A secondary link that cannot wrap fails the reflow check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({
      content:
        ".usa-footer__secondary-link a { white-space: nowrap !important; }",
    });
    await expect(expectFooterReflows(page, "big")).rejects.toThrow(
      "Text must stay inside the viewport",
    );
  });

  /**
   * Scenario: fix the contact heading at its unspaced height with hidden
   * overflow, then run the text spacing check.
   * Expected: the check rejects the text the heading clips.
   */
  test("[FT-R02] A contact heading of fixed height fails the text spacing check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__contact-heading { height: 20px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsFooterReadable(page, "default"),
    ).rejects.toThrow("Text is clipped by P");
  });
});
