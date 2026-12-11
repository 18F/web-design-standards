import { describe } from "vitest";
import { test, expect } from "#components/usa-typography/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectTableTextReachable,
  expectTextFits,
} from "#components/usa-typography/fit.mjs";

/** Increased line, paragraph, letter and word spacing on every example. */
const textSpacing = textSpacingCss("#typography-example");

/**
 * Wraps the example table in the scroll container the table component
 * documents, as a site would to let a wide table scroll on its own.
 */
const wrapTableInScrollContainer = (page) =>
  page.locator("#typography-example table").evaluate((table) => {
    const container = document.createElement("div");
    container.className = "usa-table-container--scrollable";
    container.tabIndex = 0;
    table.classList.add("usa-table");
    table.replaceWith(container);
    container.append(table);
  });

describe("default variant", () => {
  /**
   * Scenario: the type setting example at 320px.
   * Expected: every heading, paragraph and list item outside the table is
   * painted, unclipped, not overlapping, inside the viewport and reachable
   * without horizontal scrolling.
   */
  test("[TY-R01] Heading, paragraph and list text fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("default");
    await expectTextFits(page, "default");
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the section heading's paragraph gets `white-space: nowrap` at
   * 320px.
   * Expected: the reflow check rejects text that extends outside its block.
   */
  test(
    "[TY-R01] A paragraph that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await page.addStyleTag({
        content:
          ".example-spacing > h3 + p { white-space: nowrap !important; }",
      });
      await expect(expectTextFits(page, "default")).rejects.toThrow(
        "Text extends outside block",
      );
    },
  );

  /**
   * Scenario: the list item that holds the nested list is moved 6rem left at
   * 320px, and its nested list 6rem right, so the nested items keep their
   * place.
   * Expected: the reflow check rejects the item's own text outside the
   * viewport.
   */
  test(
    "[TY-R01] A parent list item pulled past the left edge fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await page.addStyleTag({
        content:
          ".example-spacing > ul > li:has(ul) { margin-left: -6rem !important; } .example-spacing > ul > li:has(ul) > ul { margin-left: 6rem !important; }",
      });
      await expect(expectTextFits(page, "default")).rejects.toThrow(
        "Text must stay inside the viewport: Unordered list item",
      );
    },
  );

  /**
   * Scenario: the nested list in the unordered list's parent item is pulled
   * 1.6em up at 320px, over the item's own text.
   * Expected: the reflow check rejects the item's text overlapping the first
   * nested item's.
   */
  test(
    "[TY-R01] A nested list pulled over its parent item's text fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await page.addStyleTag({
        content:
          ".example-spacing > ul > li:has(ul) > ul { margin-top: -1.6em !important; }",
      });
      await expect(expectTextFits(page, "default")).rejects.toThrow(
        "Text overlaps: Unordered list item / Nested unordered list item",
      );
    },
  );

  /**
   * Scenario: the type setting example at 320px. Its table sits straight in
   * the prose section with no scroll container, and body hides horizontal
   * overflow.
   * Expected: the caption, headers and cells show their text unclipped and
   * not overlapping, inside the viewport or in a scroll container inside it.
   */
  test(
    "[TY-R02] Table text is inside the viewport or a scroll container at 320px",
    { tags: ["TY-TABLE-CLIPPED"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await expectTableTextReachable(page);
    },
  );

  /**
   * Positive controls repair the fixture as documented and prove the check
   * accepts it.
   * Scenario: the table is wrapped in the documented scroll container at
   * 320px.
   * Expected: the table check accepts cells past the viewport edge that the
   * container scrolls to.
   */
  test(
    "[TY-R02] A table in a scroll container passes the table reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await wrapTableInScrollContainer(page);
      await expectTableTextReachable(page);
    },
  );

  /**
   * Scenario: the table is given a 1400px minimum width at 1280px.
   * Expected: the table check rejects cells past the viewport edge.
   */
  test(
    "[TY-R02] A table wider than the viewport fails the table reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openTypography("default");
      await page.addStyleTag({
        content: ".example-spacing > table { min-width: 1400px !important; }",
      });
      await expect(expectTableTextReachable(page)).rejects.toThrow(
        "Text must stay inside the viewport",
      );
    },
  );

  /**
   * Scenario: the table is wrapped in the documented scroll container, which
   * is given a 400px minimum width at 320px.
   * Expected: the table check rejects a scroll container that extends past
   * the viewport edge.
   */
  test(
    "[TY-R02] A scroll container wider than the viewport fails the table reflow check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await wrapTableInScrollContainer(page);
      await page.addStyleTag({
        content:
          ".usa-table-container--scrollable { min-width: 400px !important; }",
      });
      await expect(expectTableTextReachable(page)).rejects.toThrow(
        "Scroll container must stay inside the viewport",
      );
    },
  );

  /**
   * Scenario: increased line, paragraph, letter and word spacing at 320px,
   * and at 1280px, where the table fits.
   * Expected: text outside the table, and at 1280px the caption, header and
   * cell text too, stays painted, unclipped, not overlapping and inside the
   * viewport.
   */
  test("[TY-R03] Text spacing keeps heading, paragraph and list text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("default");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "default");
  });

  test("[TY-R03] Text spacing keeps all text, the table included, readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("default");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "default", { table: true });
  });

  /**
   * Scenario: with text spacing applied at 320px, the section heading's
   * paragraph is held to one line with a 1.5em maximum height and hidden
   * overflow.
   * Expected: the text spacing check rejects text clipped by its paragraph.
   */
  test(
    "[TY-R03] A paragraph held to one line fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("default");
      await page.addStyleTag({
        content: `${textSpacing} .example-spacing > h3 + p { max-height: 1.5em !important; overflow: hidden !important; }`,
      });
      await expect(expectTextFits(page, "default")).rejects.toThrow(
        "Text is clipped by P",
      );
    },
  );

  /**
   * Scenario: with text spacing applied at 1280px, the table caption is held
   * to half a line with hidden overflow.
   * Expected: the text spacing check rejects caption text clipped by the
   * caption.
   */
  test(
    "[TY-R03] A caption held to half a line fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openTypography("default");
      await page.addStyleTag({
        content: `${textSpacing} .example-spacing > table > caption { max-height: 0.5em !important; overflow: hidden !important; }`,
      });
      await expect(
        expectTextFits(page, "default", { table: true }),
      ).rejects.toThrow("Text is clipped by CAPTION: Bordered table");
    },
  );

  /**
   * Scenario: with text spacing applied at 1280px, every description cell is
   * shifted 10rem left, over its row header.
   * Expected: the text spacing check rejects cell text overlapping the row
   * header's.
   */
  test(
    "[TY-R03] A description cell shifted over its row header fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openTypography("default");
      await page.addStyleTag({
        content: `${textSpacing} .example-spacing > table td:nth-child(2) { position: relative !important; left: -10rem !important; }`,
      });
      await expect(
        expectTextFits(page, "default", { table: true }),
      ).rejects.toThrow("Text overlaps: Declaration of Independence");
    },
  );

  /**
   * Scenario: with text spacing applied at 1280px, the row header text is
   * made transparent.
   * Expected: the text spacing check rejects the unpainted header text.
   */
  test(
    "[TY-R03] A row header with transparent text fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openTypography("default");
      await page.addStyleTag({
        content: `${textSpacing} .example-spacing > table tbody th { color: transparent !important; }`,
      });
      await expect(
        expectTextFits(page, "default", { table: true }),
      ).rejects.toThrow("Text is transparent: Declaration of Independence");
    },
  );
});

describe("headings variant", () => {
  test("[TY-R01] Heading, paragraph and list text fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("headings");
    await expectTextFits(page, "headings");
  });

  /**
   * Scenario: the headings example at 320px, with the same table as the
   * type setting example.
   * Expected: the caption, headers and cells show their text inside the
   * viewport, or in a scroll container inside it.
   */
  test(
    "[TY-R02] Table text is inside the viewport or a scroll container at 320px",
    { tags: ["TY-TABLE-CLIPPED"] },
    async ({ page, openTypography }) => {
      await page.setViewportSize(narrowViewport);
      await openTypography("headings");
      await expectTableTextReachable(page);
    },
  );

  test("[TY-R03] Text spacing keeps heading, paragraph and list text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("headings");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "headings");
  });

  test("[TY-R03] Text spacing keeps all text, the table included, readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("headings");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "headings", { table: true });
  });
});

describe("line-length variant", () => {
  test("[TY-R01] The paragraph fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("line-length");
    await expectTextFits(page, "line-length");
  });

  test("[TY-R03] Text spacing keeps the paragraph readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("line-length");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "line-length");
  });

  test("[TY-R03] Text spacing keeps the paragraph readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("line-length");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "line-length");
  });
});

describe("spacing variant", () => {
  /**
   * Scenario: the type spacing grid at 320px, where its columns stack.
   * Expected: every heading, paragraph and list item is painted, unclipped,
   * not overlapping and inside the viewport.
   */
  test("[TY-R01] Column and section text fits at 320px, where the columns stack", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("spacing");
    await expectTextFits(page, "spacing");
  });

  test("[TY-R03] Text spacing keeps column and section text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("spacing");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "spacing");
  });

  test("[TY-R03] Text spacing keeps column and section text readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("spacing");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "spacing");
  });
});

describe("fonts variant", () => {
  /**
   * Scenario: the fonts example at 320px, where each typeface's description
   * and specimen columns stack.
   * Expected: every heading, paragraph and specimen Aa is painted, unclipped,
   * not overlapping and inside the viewport.
   */
  test("[TY-R01] Heading, description and specimen text fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("fonts");
    await expectTextFits(page, "fonts");
  });

  test("[TY-R03] Text spacing keeps heading, description and specimen text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("fonts");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "fonts");
  });

  test("[TY-R03] Text spacing keeps heading, description and specimen text readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("fonts");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "fonts");
  });
});

describe("consumer display example", () => {
  test("[TY-R01] Display, intro, paragraph and list text fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("display");
    await expectTextFits(page, "display");
  });

  test("[TY-R03] Text spacing keeps display, intro, paragraph and list text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("display");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "display");
  });

  test("[TY-R03] Text spacing keeps display, intro, paragraph and list text readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("display");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "display");
  });
});

describe("consumer dark background example", () => {
  test("[TY-R01] Paragraph, link and span text fits at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("dark-background");
    await expectTextFits(page, "dark-background");
  });

  test("[TY-R03] Text spacing keeps paragraph, link and span text readable at 320px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTypography("dark-background");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "dark-background");
  });

  test("[TY-R03] Text spacing keeps paragraph, link and span text readable at 1280px", async ({
    page,
    openTypography,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openTypography("dark-background");
    await page.addStyleTag({ content: textSpacing });
    await expectTextFits(page, "dark-background");
  });
});
