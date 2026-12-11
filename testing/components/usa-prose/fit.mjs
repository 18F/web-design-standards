import { expect } from "vitest";
import {
  expectBlockTextFits,
  expectInsideViewport,
  expectMarkersBesideItems,
} from "#support/layout.mjs";

/**
 * The headings and paragraphs of both examples, the demo headings above them
 * included: seven of each.
 */
const textBlocks = "#prose-example :is(h1, h2, h3, h4, h5, p)";
/** Every list item, nested ones included: 6 top-level and 11 nested. */
const listItems = "#prose-example .usa-prose li";
/**
 * The caption and the 7 header and 8 data cells of the bordered table,
 * wherever the table sits in its prose section, so a table wrapped in a
 * scroll container is still found.
 */
const tableText = "#prose-example .usa-prose table :is(caption, th, td)";
/**
 * Text blocks that never contain one another, so none may overlap: the
 * headings, paragraphs and the 6 top-level list items, whose text includes
 * their nested lists.
 */
const separateTextBlocks = `${textBlocks}, #prose-example .usa-prose > :is(ul, ol) > li`;
/** The separate text blocks and the table text. */
const separateBlocks = `${separateTextBlocks}, ${tableText}`;

const textBlockCount = 14;
const listItemCount = 17;
const tableTextCount = 16;
const separateTextBlockCount = textBlockCount + 6;
const separateBlockCount = separateTextBlockCount + tableTextCount;

/**
 * Every heading, paragraph and list item, nested items included, and its text
 * lie between the viewport's left and right edges, and the text of every
 * heading, paragraph and top-level list item is painted, unclipped and clear
 * of the others. The table is left to `expectTableReachable`.
 */
export async function expectTextReflows(page) {
  await expectInsideViewport(page, {
    selector: `${textBlocks}, ${listItems}`,
    count: textBlockCount + listItemCount,
  });
  await expectBlockTextFits(page, {
    selector: separateTextBlocks,
    count: separateTextBlockCount,
    noun: "Prose",
  });
}

/**
 * Every block of the example, the table's caption and cells included, is
 * painted, unclipped, clear of the others and inside the viewport, and the
 * page cannot be scrolled horizontally. Headings set at line height 1.2 paint
 * their glyphs up to 2px past their line box, which `expectBlockTextFits`
 * allows and the shared label check does not.
 */
export async function expectProseFits(page) {
  await expectBlockTextFits(page, {
    selector: separateBlocks,
    count: separateBlockCount,
    noun: "Prose",
  });
}

/**
 * Every part of the table can be read without losing content: its caption
 * and each cell lie inside the viewport, or inside a horizontal scroll
 * container that itself lies inside the viewport, no ancestor that hides its
 * overflow cuts either off, and the page does not need horizontal scrolling.
 * A data table may scroll on its own, but USWDS clips anything past the right
 * edge of the page, so content there is lost.
 */
export async function expectTableReachable(page) {
  const result = await page.locator(tableText).evaluateAll((elements) => {
    const viewport = document.documentElement.clientWidth;
    const span = (box) =>
      `${Math.round(box.left)} to ${Math.round(box.right)}px`;
    const problems = [];
    for (const element of elements) {
      const text = element.textContent.trim().replace(/\s+/g, " ");
      const name = `${element.tagName.toLowerCase()} "${text.slice(0, 40)}"`;
      // What must stay in view: the element itself until a horizontal scroll
      // container holds it, then that container, which scrolls to the rest.
      let box = element.getBoundingClientRect();
      let where = name;
      for (
        let ancestor = element.parentElement;
        ancestor !== document.body;
        ancestor = ancestor.parentElement
      ) {
        const overflow = getComputedStyle(ancestor).overflowX;
        const bounds = ancestor.getBoundingClientRect();
        if (
          ["hidden", "clip"].includes(overflow) &&
          (box.left < bounds.left - 1 || box.right > bounds.right + 1)
        )
          problems.push(
            `${where} is clipped by ${ancestor.tagName}: it spans ${span(box)}, the ${ancestor.tagName.toLowerCase()} ${span(bounds)}`,
          );
        if (["auto", "scroll"].includes(overflow)) {
          box = bounds;
          where = `The scroll container of ${name}`;
        }
      }
      if (box.left < -1 || box.right > viewport + 1)
        problems.push(
          `${where} ends outside the viewport: it spans ${span(box)} of ${viewport}px`,
        );
    }
    return {
      count: elements.length,
      problems,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: viewport,
    };
  });
  expect(result.count, "Table text count").toBe(tableTextCount);
  expect(result.problems, `Problems: ${result.problems.join("; ")}`).toEqual(
    [],
  );
  expect(
    result.scrollWidth,
    "The page must not require horizontal scrolling",
  ).toBeLessThanOrEqual(result.clientWidth);
}

/**
 * Each item of the bulleted and numbered lists, nested items included, paints
 * its marker beside its first line, unclipped. `capture` is as for
 * `expectMarkersBesideItems`.
 */
export const expectProseMarkersBesideItems = (page, capture) =>
  expectMarkersBesideItems(page, capture, {
    items: listItems,
    lists: "ul, ol",
  });
