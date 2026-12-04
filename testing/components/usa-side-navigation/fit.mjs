import {
  expectInsideViewport,
  expectLabelsFit,
  lengthenElementText,
} from "#support/layout.mjs";
import { expect } from "vitest";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";

/**
 * Every link, nested ones included, and its text stay inside the viewport;
 * each link's text is painted, unclipped and inside its link, links do not
 * overlap and nothing scrolls horizontally. `count` is the number of links
 * `selector` matches.
 */
export async function expectLinksFit(page, count, selector = links) {
  await expectInsideViewport(page, { selector, count });
  await expectLabelsFit(page, {
    selector,
    noun: "Side navigation",
    count,
  });
}

/** Makes every link label long enough to wrap onto several lines at 320px. */
export const lengthenLinks = (page) => lengthenElementText(page, links);

/**
 * Links of one level start their text at the same place, and each deeper
 * level starts at least 8px further right than the level above, so the
 * indents show the nesting the lists expose. `where` names the layout in the
 * failure message.
 */
export async function expectLevelsIndented(page, variant, where) {
  const starts = await page.locator(links).evaluateAll((elements) =>
    elements.map((link) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return range.getBoundingClientRect().left;
    }),
  );
  const byLevel = new Map();
  for (const [index, { level }] of layouts[variant].entries())
    byLevel.set(level, [...(byLevel.get(level) ?? []), starts[index]]);
  for (const [level, positions] of byLevel) {
    expect(
      Math.max(...positions) - Math.min(...positions),
      `Level ${level} links must start at one position ${where}`,
    ).toBeLessThanOrEqual(1);
    if (level > 1)
      expect(
        positions[0] - byLevel.get(level - 1)[0],
        `Level ${level} must start further right than level ${level - 1} ${where}`,
      ).toBeGreaterThanOrEqual(8);
  }
}
