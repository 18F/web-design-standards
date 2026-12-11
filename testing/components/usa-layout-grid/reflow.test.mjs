import { describe } from "vitest";
import { test, expect } from "#components/usa-layout-grid/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  cellText,
  documentationText,
  expectGridTextFits,
} from "#components/usa-layout-grid/fit.mjs";

describe("consumer grid example", () => {
  /**
   * Scenario: responsive, fixed, auto and fill columns, offsets, a large gap
   * and a nested grid at 320px.
   * Expected: responsive columns stack, and all column text is painted,
   * unclipped, not overlapping, inside the viewport and reachable without
   * horizontal scrolling.
   */
  test("[LG-R01] Column text fits at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("grid");
    await expectGridTextFits(page, { selector: cellText, count: 18 });
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the paragraphs in `grid-col-8` columns get `white-space: nowrap`
   * at 320px.
   * Expected: the reflow check rejects text that extends outside its block.
   */
  test(
    "[LG-R01] A fixed column whose text cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(narrowViewport);
      await openLayoutGrid("grid");
      await page.addStyleTag({
        content: ".grid-col-8 > p { white-space: nowrap !important; }",
      });
      await expect(
        expectGridTextFits(page, { selector: cellText, count: 18 }),
      ).rejects.toThrow("Text extends outside block");
    },
  );

  /**
   * Scenario: the large-gap row gets a -3rem left margin at 320px.
   * Expected: the reflow check rejects text outside the viewport.
   */
  test(
    "[LG-R01] A row pulled past the left edge fails the reflow check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(narrowViewport);
      await openLayoutGrid("grid");
      await page.addStyleTag({
        content: ".grid-row.grid-gap-lg { margin-left: -3rem !important; }",
      });
      await expect(
        expectGridTextFits(page, { selector: cellText, count: 18 }),
      ).rejects.toThrow("Text must stay inside the viewport");
    },
  );

  /**
   * Scenario: increased line, paragraph, letter and word spacing on
   * responsive, fixed, auto and fill columns, offsets, a large gap and a
   * nested grid, at 320px and 1280px.
   * Expected: all column text is unclipped, not overlapping and inside the
   * viewport.
   */
  test("[LG-R03] Text spacing keeps column text readable at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("grid");
    await page.addStyleTag({ content: textSpacingCss("*") });
    await expectGridTextFits(page, { selector: cellText, count: 18 });
  });

  test("[LG-R03] Text spacing keeps column text readable at 1280px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openLayoutGrid("grid");
    await page.addStyleTag({ content: textSpacingCss("*") });
    await expectGridTextFits(page, { selector: cellText, count: 18 });
  });

  /**
   * Scenario: with text spacing applied at 320px, the paragraphs in
   * `grid-col-4` columns are held to one line with a 1.5em maximum height and
   * hidden overflow.
   * Expected: the text spacing check rejects text clipped by its paragraph.
   */
  test(
    "[LG-R03] A column held to one line of text fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(narrowViewport);
      await openLayoutGrid("grid");
      await page.addStyleTag({
        content: `${textSpacingCss("*")} .grid-col-4 > p { max-height: 1.5em !important; overflow: hidden !important; }`,
      });
      await expect(
        expectGridTextFits(page, { selector: cellText, count: 18 }),
      ).rejects.toThrow("Text is clipped by P");
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the shipped documentation page at 320px.
   * Expected: headings, paragraphs and the small-screen sidenav links are
   * painted, unclipped, not overlapping, inside the viewport and reachable
   * without horizontal scrolling.
   */
  test("[LG-R01] Main content and sidenav text fit at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("default");
    await expectGridTextFits(page, {
      selector: documentationText.small,
      count: 19,
    });
  });

  /**
   * Scenario: text spacing on the shipped documentation page, with the
   * sidenav below the main content at 320px and beside it at 1280px.
   * Expected: headings, paragraphs and sidenav links are unclipped, not
   * overlapping and inside the viewport.
   */
  test("[LG-R03] Text spacing keeps main content and sidenav text readable at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("default");
    await page.addStyleTag({ content: textSpacingCss("*") });
    await expectGridTextFits(page, {
      selector: documentationText.small,
      count: 19,
    });
  });

  test("[LG-R03] Text spacing keeps main content and sidenav text readable at 1280px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openLayoutGrid("default");
    await page.addStyleTag({ content: textSpacingCss("*") });
    await expectGridTextFits(page, {
      selector: documentationText.desktop,
      count: 19,
    });
  });
});

describe("consumer gaps example", () => {
  /**
   * Scenario: a row of two `grid-col-6` columns in a grid container for every
   * documented gap (`grid-gap`, sm, md, lg, 0, 2px, 05 and 1 to 6), at 320px.
   * `grid-gap-5` and `grid-gap-6` pull the row 4px and 8px past the
   * container's padding.
   * Expected: all text stays inside the viewport, unclipped and not
   * overlapping, and the page cannot be scrolled horizontally.
   */
  test("[LG-R02] Rows with every documented gap fit at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("gaps");
    await expectGridTextFits(page, { selector: cellText, count: 26 });
  });

  /**
   * Scenario: the large-gap row is shifted 10rem right at 320px.
   * Expected: the gap check rejects text outside the viewport.
   */
  test(
    "[LG-R02] A row shifted past the right edge fails the gap check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(narrowViewport);
      await openLayoutGrid("gaps");
      await page.addStyleTag({
        content:
          ".grid-row.grid-gap-lg { position: relative !important; left: 10rem !important; }",
      });
      await expect(
        expectGridTextFits(page, { selector: cellText, count: 26 }),
      ).rejects.toThrow("Text must stay inside the viewport");
    },
  );

  /**
   * USWDS hides horizontal overflow on body, so the no-scroll check can only
   * fail on a page that removes that rule.
   * Scenario: body overflow is visible and a 400px block widens the grid
   * container at 320px.
   * Expected: the no-scroll check rejects a page the user can scroll
   * horizontally.
   */
  test(
    "[LG-R02] A too-wide page without the body overflow rule fails the no-scroll check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(narrowViewport);
      await openLayoutGrid("gaps");
      await page.addStyleTag({
        content:
          'body { overflow-x: visible !important; } .grid-container::after { content: ""; display: block; width: 400px; height: 1px; }',
      });
      await expect(
        expectGridTextFits(page, { selector: cellText, count: 26 }),
      ).rejects.toThrow("Layout grid page must not scroll horizontally");
    },
  );
});
