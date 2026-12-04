import { expect } from "vitest";
import {
  expectListItemsFit,
  expectMarkersBesideItems,
  lengthenFirstTextNode,
} from "#support/layout.mjs";

/**
 * Items of the bulleted and numbered lists, including nested ones. The
 * unstyled list has no markers by design.
 */
const markedItems = ".usa-list:not(.usa-list--unstyled) li";

/**
 * Every item's text, nested items included, stays inside the viewport; every
 * top-level item's text is painted, unclipped and inside its item, and items
 * do not overlap. `count` is the number of top-level items.
 */
export const expectItemsFit = (page, count) =>
  expectListItemsFit(page, count, {
    items: ".usa-list li",
    topLevel: ".usa-list > li",
  });

/** Makes every item long enough to wrap onto several lines at 320px. */
export const lengthenItems = (page) =>
  lengthenFirstTextNode(page, ".usa-list > li");

/**
 * Each marked item paints its bullet or number level with its first line of
 * text, left of the item, unclipped, as expectMarkersBesideItems checks.
 * `capture` is as for that check, and each item is named by its list.
 */
export const expectListMarkersBesideItems = (page, capture) =>
  expectMarkersBesideItems(page, capture, {
    items: markedItems,
    lists: ".usa-list",
  });

/**
 * On a narrow screen the three example columns stack: each list starts below
 * the previous one.
 */
export async function expectListsStacked(page) {
  const boxes = await page
    .locator("#list-example .usa-list")
    .evaluateAll((lists) =>
      lists.map((list) => list.getBoundingClientRect().toJSON()),
    );
  expect(boxes.length, "List count").toBe(3);
  for (let next = 1; next < boxes.length; next += 1)
    expect(
      boxes[next].top,
      `List ${next + 1} must stack below list ${next}`,
    ).toBeGreaterThanOrEqual(boxes[next - 1].bottom - 1);
}
