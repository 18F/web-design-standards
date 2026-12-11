import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectCollectionFits,
  lengthenTitles,
} from "#components/usa-collection/fit.mjs";

/**
 * Scenario: at 320px, lengthen every title to several lines.
 * Expected: every title, description, author, date, source, tag, calendar
 * date and picture stays inside the viewport, text wraps without clipping
 * or overlap, and nothing scrolls horizontally.
 */
async function expectLongTitlesReflow(page, variant) {
  await page.setViewportSize(narrowViewport);
  await lengthenTitles(page);
  await expectCollectionFits(page, variant);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the collection at 1280px.
 * Expected: every text part stays inside its element without clipping or
 * overlap.
 */
async function expectSpacedCollectionFits(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectCollectionFits(page, variant);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the collection at 1280px and, with long titles, at 320px.
 * Expected: every text part stays inside its element without clipping or
 * overlap in both layouts.
 */
async function expectTextSpacingKeepsTextReadable(page, variant) {
  await expectSpacedCollectionFits(page, variant);
  await expectLongTitlesReflow(page, variant);
}

describe("default variant", () => {
  test("[CL-R01] Long titles wrap inside the viewport at 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectLongTitlesReflow(page, "default");
  });

  test("[CL-R02] Text spacing keeps every title and item text readable at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectTextSpacingKeepsTextReadable(page, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-R01] Long titles wrap inside the viewport at 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectLongTitlesReflow(page, "fancy-date");
  });

  test("[CL-R02] Text spacing keeps every title and item text readable at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectTextSpacingKeepsTextReadable(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-R01] Long titles wrap inside the viewport at 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectLongTitlesReflow(page, "media");
  });

  test("[CL-R02] Text spacing keeps every title and item text readable at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectTextSpacingKeepsTextReadable(page, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-R01] Long titles wrap inside the viewport at 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectLongTitlesReflow(page, "only-headers");
  });

  test("[CL-R02] Text spacing keeps every title and item text readable at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectTextSpacingKeepsTextReadable(page, "only-headers");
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
   * Scenario: keep the title links on one line, then run the reflow check.
   * Expected: the check rejects title text outside the viewport.
   */
  test("[CL-R01] A title that cannot wrap fails the reflow check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content: ".usa-collection__heading a { white-space: nowrap !important; }",
    });
    await expect(expectLongTitlesReflow(page, "default")).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: at 1280px, fix each description at the height it measures
   * before spacing, with hidden overflow, check that the unspaced text still
   * fits, then run the text spacing check.
   * Expected: the check rejects the text the descriptions clip once spaced.
   */
  test("[CL-R02] A description of fixed height fails the text spacing check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await page
      .locator(".usa-collection__description")
      .evaluateAll((descriptions) => {
        for (const description of descriptions) {
          const { height } = description.getBoundingClientRect();
          description.style.setProperty("height", `${height}px`, "important");
          description.style.setProperty("overflow", "hidden", "important");
        }
      });
    // Only the spacing can clip the text: it fits the fixed heights unspaced.
    await expectCollectionFits(page, "media");
    await expect(expectSpacedCollectionFits(page, "media")).rejects.toThrow(
      "Text is clipped by P",
    );
  });

  /**
   * Scenario: give each picture a fixed 400px width, then run the reflow
   * check.
   * Expected: the check rejects the pictures that reach past the viewport.
   */
  test("[CL-R01] A picture of fixed width fails the reflow check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await page.addStyleTag({
      content:
        ".usa-collection__img { width: 400px !important; max-width: none !important; flex: none !important; }",
    });
    await expect(expectLongTitlesReflow(page, "media")).rejects.toThrow(
      "outside the viewport",
    );
  });
});
