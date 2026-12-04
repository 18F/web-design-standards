import { describe } from "vitest";
import { test, expect } from "#components/usa-icon/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectStoryTextFits } from "#components/usa-icon/fit.mjs";

/** Opens `variant` at `viewport`, with the text spacing style sheet when `spacing`. */
async function openStory(page, openIcon, variant, viewport, spacing = false) {
  await page.setViewportSize(viewport);
  await openIcon(variant);
  if (spacing) await page.addStyleTag({ content: textSpacingCss("*") });
}

describe("default variant", () => {
  /**
   * Scenario: the gallery at 320px.
   * Expected: the filter label, the count and every icon name are unclipped,
   * not overlapping and inside their tiles and the viewport, and the page
   * does not scroll horizontally.
   */
  test(
    "[IC-R01] Text fits at 320px",
    { tags: ["IC-LONG-TILE-NAME-OVERFLOW"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "default", narrowViewport);
      await expectStoryTextFits(page, "default");
    },
  );

  /**
   * Scenario: increased line, paragraph, letter and word spacing on the
   * gallery at 1280px.
   * Expected: the filter label, the count and every icon name are unclipped,
   * not overlapping and inside their tiles and the viewport.
   */
  test(
    "[IC-R02] Text spacing keeps text readable",
    { tags: ["IC-TILE-NAME-OVERFLOW"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "default", desktopContext.viewport, true);
      await expectStoryTextFits(page, "default");
    },
  );
});

describe("sizes variant", () => {
  /**
   * Scenario: the sizes story's paragraphs and table at 320px.
   * Expected: every paragraph, the caption and every header and code cell
   * are painted, unclipped, not overlapping, inside the viewport and
   * reachable without horizontal scrolling.
   */
  test(
    "[IC-R01] Text fits at 320px",
    { tags: ["IC-SIZES-TABLE-CLIPPED"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "sizes", narrowViewport);
      await expectStoryTextFits(page, "sizes");
    },
  );

  test("[IC-R02] Text spacing keeps text readable", async ({
    page,
    openIcon,
  }) => {
    await openStory(page, openIcon, "sizes", desktopContext.viewport, true);
    await expectStoryTextFits(page, "sizes");
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the first gallery tile gets a -3rem left margin at 320px.
   * Expected: the text fit check rejects text outside the viewport.
   */
  test(
    "[IC-R01] A tile pulled past the left edge fails the text fit check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "default", narrowViewport);
      await page.addStyleTag({
        content: ".icon-example:first-child { margin-left: -3rem; }",
      });
      await expect(expectStoryTextFits(page, "default")).rejects.toThrow(
        /Text must stay inside the viewport: accessibility_new/,
      );
    },
  );

  /**
   * Scenario: at 320px the sizes table moves into a focusable USWDS scroll
   * container (`usa-table-container--scrollable`), which is then widened to
   * the table's own width.
   * Expected: the text fit check accepts the table scrolling inside its
   * container and rejects the container running past the right edge.
   */
  test(
    "[IC-R01] The text fit check accepts a scroll container for the sizes table and rejects a wider one",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "sizes", narrowViewport);
      await page.locator("#icon-example table").evaluate((table) => {
        const container = document.createElement("div");
        container.className = "usa-table-container--scrollable";
        container.tabIndex = 0;
        table.before(container);
        container.append(table);
      });
      await expectStoryTextFits(page, "sizes");
      await page.addStyleTag({
        content: ".usa-table-container--scrollable { width: max-content; }",
      });
      await expect(expectStoryTextFits(page, "sizes")).rejects.toThrow(
        /Scroll container must stay inside the viewport: Pixels/,
      );
    },
  );

  /**
   * Scenario: with text spacing applied, the sizes story's first paragraph
   * is held to one line height with hidden overflow and no wrapping, 8em
   * wide.
   * Expected: the text fit check rejects text clipped by its paragraph.
   */
  test(
    "[IC-R02] A paragraph held to one short line fails the text fit check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openStory(page, openIcon, "sizes", desktopContext.viewport, true);
      await page.addStyleTag({
        content:
          "#icon-example p:first-child { width: 8em; white-space: nowrap; overflow: hidden; }",
      });
      await expect(expectStoryTextFits(page, "sizes")).rejects.toThrow(
        /Text is clipped by P: An icon relative to font size/,
      );
    },
  );
});
