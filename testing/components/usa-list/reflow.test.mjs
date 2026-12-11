import { describe } from "vitest";
import { test, expect } from "#components/usa-list/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectItemsFit,
  expectListsStacked,
  expectListMarkersBesideItems,
  lengthenItems,
} from "#components/usa-list/fit.mjs";

/**
 * The columns stack, the nine items wrap inside their lists and every bullet
 * and number stays beside its item.
 */
async function expectDefaultReflows(page) {
  await expectListsStacked(page);
  await expectItemsFit(page, 9);
  await expectListMarkersBesideItems(page);
}

describe("default variant", () => {
  /**
   * Scenario: 320px, every item lengthened to several lines.
   * Expected: the columns stack, items wrap without clipping or overlap,
   * markers stay visible beside their items and nothing scrolls horizontally.
   */
  test("[LS-R01] Long items wrap with their bullets and numbers visible at 320px", async ({
    page,
    openList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openList();
    await lengthenItems(page);
    await expectDefaultReflows(page);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the lengthened ordered list items get `white-space: nowrap` at
   * 320px.
   * Expected: the reflow check rejects item text outside the viewport.
   */
  test(
    "[LS-R01] An item that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await page.setViewportSize(narrowViewport);
      await openList();
      await lengthenItems(page);
      await page.addStyleTag({
        content: "ol.usa-list li { white-space: nowrap !important; }",
      });
      await expect(expectItemsFit(page, 9)).rejects.toThrow(
        "outside the viewport",
      );
    },
  );

  /**
   * Scenario: every list gets `list-style-type: none` at 320px.
   * Expected: the marker check rejects items with no ink beside them.
   */
  test(
    "[LS-R01] A list without markers fails the marker check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await page.setViewportSize(narrowViewport);
      await openList();
      await page.addStyleTag({
        content: ".usa-list { list-style-type: none !important; }",
      });
      await expect(expectListMarkersBesideItems(page)).rejects.toThrow(
        "marker is not painted beside the item",
      );
    },
  );

  /**
   * Scenario: the ordered list's padding shrinks to 1.5ch and it hides its
   * overflow at 320px, so its numbers are clipped.
   * Expected: the marker check rejects ink at the clipping edge.
   */
  test(
    "[LS-R01] A marker clipped by its list fails the marker check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await page.setViewportSize(narrowViewport);
      await openList();
      await page.addStyleTag({
        content:
          "ol.usa-list { padding-left: 1.5ch !important; overflow: hidden !important; }",
      });
      await expect(expectListMarkersBesideItems(page)).rejects.toThrow(
        "marker is cut off",
      );
    },
  );

  /**
   * Scenario: the specified line, letter and word spacing on long items at
   * 320px.
   * Expected: items do not clip or overlap and every marker stays beside its
   * item.
   */
  test("[LS-R02] Text spacing keeps long items readable with their markers beside them at 320px", async ({
    page,
    openList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openList();
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenItems(page);
    await expectDefaultReflows(page);
  });

  test("[LS-R02] Text spacing keeps the three columns readable with their markers beside the items", async ({
    page,
    openList,
  }) => {
    await openList();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectItemsFit(page, 9);
    await expectListMarkersBesideItems(page);
  });

  /**
   * Scenario: text spacing on long items whose ordered list items are held to
   * a 1.5em height with hidden overflow at 320px.
   * Expected: the text spacing check rejects the clipped item text.
   */
  test(
    "[LS-R02] A fixed-height item fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await page.setViewportSize(narrowViewport);
      await openList();
      await page.addStyleTag({
        content: `${textSpacingCss()} ol.usa-list li { height: 1.5em !important; overflow: hidden !important; }`,
      });
      await lengthenItems(page);
      await expect(expectItemsFit(page, 9)).rejects.toThrow(/clipped/);
    },
  );
});

describe("consumer nested example", () => {
  test("[LS-R01] Nested items wrap with their bullets and numbers visible at 320px", async ({
    page,
    openList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openList("nested");
    await lengthenItems(page);
    await expectItemsFit(page, 4);
    await expectListMarkersBesideItems(page);
  });

  test("[LS-R02] Text spacing keeps nested items readable with their markers beside them at 320px", async ({
    page,
    openList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openList("nested");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenItems(page);
    await expectItemsFit(page, 4);
    await expectListMarkersBesideItems(page);
  });
});
