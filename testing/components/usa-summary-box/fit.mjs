import { expect } from "vitest";
import {
  expectInsideViewport,
  expectLabelsFit,
  expectListItemsFit,
  expectMarkersBesideItems,
  lengthenElementText,
  lengthenFirstTextNode,
} from "#support/layout.mjs";
import {
  labels,
  links,
  sentences,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Every item's text, link text included, is painted, unclipped and inside
 * its item, items do not overlap and nothing scrolls horizontally. Every line
 * of text in the summary box, the heading's included, is painted inside the
 * box's border and unclipped by the heading, the box or any other ancestor.
 * The heading and every link stay inside the viewport, line by line, the
 * heading's last line ends above the list and the box ends above the content
 * after it. A wrapped link's box spans the lines of its sentence, so links
 * are held to the viewport and to their item rather than compared box to
 * box. The heading's 1.1 line height puts its text rectangles a pixel or two
 * outside its own box without clipping, so its text is held to the border,
 * the viewport and the list rather than to its own box.
 */
export async function expectSummaryBoxFits(page) {
  await expectListItemsFit(page, sentences.length, {
    items: ".usa-list li",
    topLevel: ".usa-list > li",
  });
  await expectLabelsFit(page, {
    selector: ".usa-summary-box",
    noun: "Summary box",
    count: 1,
  });
  await expectInsideViewport(page, {
    selector: `.usa-summary-box__heading, ${links}`,
    count: 1 + labels.length,
  });
  const { headingLines, list, box, after } = await page.evaluate(() => {
    const bounds = (selector) =>
      document.querySelector(selector).getBoundingClientRect().toJSON();
    const range = document.createRange();
    range.selectNodeContents(
      document.querySelector(".usa-summary-box__heading"),
    );
    return {
      headingLines: [...range.getClientRects()]
        .filter((line) => line.width > 0 && line.height > 0)
        .map((line) => line.bottom),
      list: bounds(".usa-summary-box .usa-list"),
      box: bounds(".usa-summary-box"),
      after: bounds("#after-summary-box"),
    };
  });
  expect(headingLines.length, "Lines of the heading's text").toBeGreaterThan(0);
  expect(
    Math.max(...headingLines),
    `Bottom of the heading's text, above the list's top at ${list.top}px`,
  ).toBeLessThanOrEqual(list.top + 1);
  expect(
    box.bottom,
    `Bottom of the summary box, above the content after it at ${after.top}px`,
  ).toBeLessThanOrEqual(after.top);
}

/**
 * Makes the heading, the text before each item's first link and every link
 * label long enough to wrap onto several lines at 320px.
 */
export async function lengthenSummaryBox(page) {
  await page.locator(".usa-summary-box__heading").evaluate((heading) => {
    heading.textContent = `${heading.textContent.trim()} for a winter storm warning in your county`;
  });
  await lengthenFirstTextNode(page, ".usa-list > li");
  await lengthenElementText(page, links);
}

/**
 * Each item of the summary box's bulleted list paints its bullet beside its
 * first line of text, unclipped, as expectMarkersBesideItems checks.
 * `capture` is as for that check.
 */
export const expectSummaryBoxMarkersBesideItems = (page, capture) =>
  expectMarkersBesideItems(page, capture, {
    items: ".usa-list:not(.usa-list--unstyled) li",
    lists: ".usa-list",
  });
