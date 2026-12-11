import { expectBlockTextFits } from "#support/layout.mjs";

/**
 * Every text block outside the example table: headings, paragraphs, list
 * items and spans placed straight in a div (the dark background span and the
 * fonts specimen's Aa). Text belongs to the innermost block, so a list item
 * that holds a nested list is measured by its own text.
 */
const textBlocks =
  "#typography-example :is(h1, h2, h3, h4, h5, h6, p, li, div > span)";

/** The number of text blocks outside the table in each example. */
const textBlockCounts = {
  default: 31,
  headings: 28,
  "line-length": 1,
  spacing: 20,
  fonts: 14,
  display: 7,
  "dark-background": 2,
};

/** The example table's caption, its 3 column headers and its 4 rows of 3. */
const tableText = "#typography-example table :is(caption, th, td)";
const tableTextCount = 16;

/**
 * Every heading, paragraph, list item and span is painted, unclipped, inside
 * its block and the viewport and clear of the other blocks' text, and the
 * page does not scroll horizontally. With `table`, the caption, headers and
 * cells are blocks too and must meet the same rules.
 */
export async function expectTextFits(page, variant, { table = false } = {}) {
  await expectBlockTextFits(page, {
    selector: table ? `${textBlocks}, ${tableText}` : textBlocks,
    count: textBlockCounts[variant] + (table ? tableTextCount : 0),
    noun: "Typography",
  });
}

/**
 * The example table's caption, headers and cells are painted, unclipped,
 * inside their cells and clear of each other's text, and each shows its text
 * inside the viewport or inside a horizontal scroll container that is itself
 * inside the viewport, where the user can scroll to it. USWDS hides
 * horizontal overflow on body (uswds-elements/_body.scss), which propagates
 * to the viewport, so table text past the viewport edge is cut off and no
 * scrolling reaches it.
 */
export async function expectTableTextReachable(page) {
  await expectBlockTextFits(page, {
    selector: tableText,
    count: tableTextCount,
    noun: "Typography",
    scrollContainers: true,
  });
}
