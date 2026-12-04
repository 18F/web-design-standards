import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectSummaryBoxMarkersBesideItems,
  expectSummaryBoxFits,
  lengthenSummaryBox,
} from "#components/usa-summary-box/fit.mjs";

/**
 * Scenario: at 320px, lengthen the heading, the text of each item and every
 * link label to several lines.
 * Expected: the heading, items and links wrap inside the viewport and the
 * box's border without clipping or overlap, every bullet stays beside its
 * item and nothing scrolls horizontally.
 */
async function expectLongContentReflows(page) {
  await page.setViewportSize(narrowViewport);
  await lengthenSummaryBox(page);
  await expectSummaryBoxFits(page);
  await expectSummaryBoxMarkersBesideItems(page);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the summary box at 1280px and, with long content, at
 * 320px.
 * Expected: the heading, items and links stay readable inside the box's
 * border without clipping or overlap, with every bullet beside its item, in
 * both layouts.
 */
async function expectTextSpacingKeepsContentReadable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectSummaryBoxFits(page);
  await expectSummaryBoxMarkersBesideItems(page);
  await expectLongContentReflows(page);
}

describe("default variant", () => {
  test("[SB-R01] Long content wraps inside the viewport with bullets beside the items at 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectLongContentReflows(page);
  });

  test("[SB-R02] Text spacing keeps the heading, items and links readable at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectTextSpacingKeepsContentReadable(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: keep the third item on one line, then run the reflow check.
   * Expected: the check rejects item text outside the viewport.
   */
  test("[SB-R01] An item that cannot wrap fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li:nth-child(3) { white-space: nowrap !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: pull the list up over the heading, then run the reflow check.
   * Expected: the check rejects the heading text that the list starts
   * above.
   */
  test("[SB-R01] A list drawn over the heading fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box .usa-list { margin-top: -3rem !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "Bottom of the heading's text, above the list's top",
    );
  });

  /**
   * Scenario: cut the heading down to a sliver of its first line with hidden
   * overflow, then run the reflow check.
   * Expected: the check rejects the heading text the heading clips.
   */
  test("[SB-R01] A heading clipped to a sliver fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box__heading { height: 0.4em !important; overflow: hidden !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "Text is clipped by H3",
    );
  });

  /**
   * Scenario: hold the heading to one line's height, so its wrapped text
   * spills out of it over the list, then run the reflow check.
   * Expected: the check rejects the heading text that runs onto the list.
   */
  test("[SB-R01] A heading whose text runs onto the list fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box__heading { height: 1em !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "Bottom of the heading's text, above the list's top",
    );
  });

  /**
   * Scenario: pull the content after the summary box up over its last item
   * with a negative bottom margin, then run the reflow check.
   * Expected: the check rejects the box that ends below the top of the
   * content after it.
   */
  test("[SB-R01] A summary box drawn under the content after it fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box { margin-bottom: -5rem !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "Bottom of the summary box, above the content after it",
    );
  });

  /**
   * Scenario: remove the list's bullets, then run the reflow check.
   * Expected: the check rejects items with no ink beside them.
   */
  test("[SB-R01] A list without bullets fails the reflow check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box .usa-list { list-style-type: none !important; }",
    });
    await expect(expectLongContentReflows(page)).rejects.toThrow(
      "marker is not painted beside the item",
    );
  });

  /**
   * Scenario: hold each item to one line's height with hidden overflow, then
   * run the text spacing check.
   * Expected: the check rejects the text each item clips.
   */
  test("[SB-R02] An item of fixed height fails the text spacing check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li { height: 1.5em !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingKeepsContentReadable(page)).rejects.toThrow(
      "Text is clipped by LI",
    );
  });

  /**
   * Scenario: hold the summary box to a fixed height with visible overflow,
   * then run the text spacing check.
   * Expected: the check rejects the text that runs past the box's border.
   */
  test("[SB-R02] A summary box of fixed height fails the text spacing check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box { height: 6rem !important; }",
    });
    await expect(expectTextSpacingKeepsContentReadable(page)).rejects.toThrow(
      "Text extends outside label 1",
    );
  });
});
