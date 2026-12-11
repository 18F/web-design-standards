import { describe } from "vitest";
import { test, expect } from "#components/usa-prose/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectProseFits,
  expectProseMarkersBesideItems,
  expectTableReachable,
  expectTextReflows,
} from "#components/usa-prose/fit.mjs";

/**
 * Moves the sample table, given the `usa-table` class, into a new focusable
 * div of `className`, as the table component's scrollable story wraps a wide
 * table, and returns the div.
 */
async function wrapTable(page, className) {
  await page
    .locator("#prose-example .usa-prose > table")
    .evaluate((table, name) => {
      const container = document.createElement("div");
      container.className = name;
      container.tabIndex = 0;
      table.classList.add("usa-table");
      table.replaceWith(container);
      container.append(table);
    }, className);
  return page.locator(`#prose-example .usa-prose > .${className}`);
}

describe("default variant", () => {
  /**
   * Scenario: 320px.
   * Expected: headings, paragraphs and list items, nested ones included, wrap
   * inside the viewport, their text stays painted, unclipped and clear of the
   * other blocks, and every bullet and number stays visible beside its item.
   */
  test("[PR-R01] Headings, paragraphs and list items wrap inside the viewport at 320px", async ({
    page,
    openProse,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProse();
    await expectTextReflows(page);
    await expectProseMarkersBesideItems(page);
  });

  /**
   * Scenario: 320px.
   * Expected: the caption and every header and data cell lie inside the
   * viewport, or inside a scroll container that does, so no part of the
   * table is cut off.
   */
  test(
    "[PR-R01] The caption and every table cell stay readable at 320px",
    { tags: ["PR-TABLE-CLIPPED"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      await expectTableReachable(page);
    },
  );

  /**
   * Scenario: the specified line, letter and word spacing at 1280px.
   * Expected: every heading, paragraph, list item, the caption and every
   * table cell stays painted, unclipped and clear of the others, and every
   * marker stays beside its item.
   */
  test("[PR-R02] Text spacing keeps every block readable and clear of the others", async ({
    page,
    openProse,
  }) => {
    await openProse();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectProseFits(page);
    await expectProseMarkersBesideItems(page);
  });

  /**
   * Scenario: the specified line, letter and word spacing at 320px.
   * Expected: headings, paragraphs and list items still wrap inside the
   * viewport, their text stays painted, unclipped and clear of the other
   * blocks, and every marker stays beside its item.
   */
  test("[PR-R02] Text spacing keeps headings, paragraphs and list items readable at 320px", async ({
    page,
    openProse,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProse();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTextReflows(page);
    await expectProseMarkersBesideItems(page);
  });

  /**
   * Scenario: the specified line, letter and word spacing at 320px.
   * Expected: no part of the table is cut off.
   */
  test(
    "[PR-R02] Text spacing keeps every part of the table readable at 320px",
    { tags: ["PR-TABLE-CLIPPED"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      await page.addStyleTag({ content: textSpacingCss() });
      await expectTableReachable(page);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: the paragraphs get `white-space: nowrap` at 320px.
   * Expected: the reflow check rejects paragraph text outside the viewport.
   */
  test(
    "[PR-R01] A paragraph that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      await page.addStyleTag({
        content: ".usa-prose > p { white-space: nowrap !important; }",
      });
      await expect(expectTextReflows(page)).rejects.toThrow(
        "ends outside the viewport",
      );
    },
  );

  /**
   * Scenario: at 320px the paragraphs are held to a 1.5em height with hidden
   * overflow.
   * Expected: the reflow check rejects the paragraph text clipped by its box.
   */
  test(
    "[PR-R01] A fixed-height paragraph at 320px fails the reflow check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      await page.addStyleTag({
        content:
          ".usa-prose > p { height: 1.5em !important; overflow: hidden !important; }",
      });
      await expect(expectTextReflows(page)).rejects.toThrow(
        /Text is clipped by P/,
      );
    },
  );

  /**
   * Scenario: at 1280px, where the table otherwise fits, it is held 1400px
   * wide with no scroll container.
   * Expected: the table check rejects the cells past the right edge.
   */
  test(
    "[PR-R01] A table wider than the viewport fails the table check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await openProse();
      await expectTableReachable(page);
      await page.addStyleTag({
        content: ".usa-prose > table { width: 1400px !important; }",
      });
      await expect(expectTableReachable(page)).rejects.toThrow(
        "ends outside the viewport",
      );
    },
  );

  /**
   * Scenario: at 320px the table is wrapped in a
   * `.usa-table-container--scrollable` that scrolls horizontally, then that
   * container is held 1400px wide.
   * Expected: the table check accepts the table that scrolls in its container
   * and rejects the container that runs past the right edge.
   */
  test(
    "[PR-R01] The table check accepts a table in a scroll container and rejects one wider than the viewport",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      const container = await wrapTable(
        page,
        "usa-table-container--scrollable",
      );
      await expectTableReachable(page);
      await container.evaluate((element) => {
        element.style.width = "1400px";
      });
      await expect(expectTableReachable(page)).rejects.toThrow(
        /The scroll container of .* ends outside the viewport/,
      );
    },
  );

  /**
   * Scenario: at 320px the table is wrapped in a container that hides its
   * overflow instead of scrolling.
   * Expected: the table check rejects the cells the container cuts off.
   */
  test(
    "[PR-R01] A table in a container that hides its overflow fails the table check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      const container = await wrapTable(page, "clipped-table");
      await container.evaluate((element) => {
        element.style.overflow = "hidden";
      });
      await expect(expectTableReachable(page)).rejects.toThrow(
        "is clipped by DIV",
      );
    },
  );

  /**
   * Scenario: every list gets `list-style-type: none` at 320px.
   * Expected: the marker check rejects items with no ink beside them.
   */
  test(
    "[PR-R01] A list without markers fails the marker check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await page.setViewportSize(narrowViewport);
      await openProse();
      await page.addStyleTag({
        content: ".usa-prose :is(ul, ol) { list-style-type: none !important; }",
      });
      await expect(expectProseMarkersBesideItems(page)).rejects.toThrow(
        "marker is not painted beside the item",
      );
    },
  );

  /**
   * Scenario: text spacing at 1280px on paragraphs held to a 1.5em height
   * with hidden overflow.
   * Expected: the fit check rejects the paragraph text clipped by its box.
   */
  test(
    "[PR-R02] A fixed-height paragraph with text spacing fails the fit check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await openProse();
      await page.addStyleTag({
        content: `${textSpacingCss()} .usa-prose > p { height: 1.5em !important; overflow: hidden !important; }`,
      });
      await expect(expectProseFits(page)).rejects.toThrow(
        /Text is clipped by P/,
      );
    },
  );
});
