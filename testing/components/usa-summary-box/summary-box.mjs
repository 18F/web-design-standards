import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { desktopContext } from "#support/isolation.mjs";

export const links = ".usa-summary-box__link";

/**
 * At 1280px every link fits on one line. At 320px the second link wraps onto
 * a second line.
 */
export const viewports = [desktopContext.viewport, narrowViewport];

/** The story's link labels in document order. */
export const labels = [
  "find shelter",
  "your community’s warning system",
  "frostbite",
  "hypothermia",
  "home",
  "car",
];

/** The heading that names the summary box's region. */
export const heading = "Key information";

/** The sentence of each list item, as rendered. */
export const sentences = [
  "If you are under a winter storm warning, find shelter right away.",
  "Sign up for your community’s warning system.",
  "Learn the signs of, and basic treatments for, frostbite and hypothermia.",
  "Gather emergency supplies for your home and your car.",
];

/** The link indexes the consumer script recorded, in activation order. */
export const clicks = recordsOf("summaryBoxClicks");

/**
 * The position of the focused element among the summary box's links, or -1
 * when focus is elsewhere.
 */
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/**
 * Focuses the sentinel before the summary box, then presses Tab once per
 * link, expecting each press to land on the next link in document order.
 * `visit(index, before)` runs on each link, where `before` is an
 * unfocusedShot taken before that press when `unfocusedShots` is on.
 * `options` pass to `expectTabThroughLinks`, such as `unfocusedShots`.
 */
export const walkLinks = (page, visit, options = {}) =>
  expectTabThroughLinks(page, labels, {
    name: "summary-box",
    selector: links,
    visit,
    ...options,
  });

/**
 * Every link renders on one line box at the current width, so checks that
 * read a link's box read its whole label.
 */
export async function expectEachLinkOnOneLine(page) {
  const lines = await page
    .locator(links)
    .evaluateAll((elements) =>
      elements.map((element) => element.getClientRects().length),
    );
  expect(lines, "Line boxes of each link").toEqual(labels.map(() => 1));
}
