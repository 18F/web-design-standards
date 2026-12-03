import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { linkLabels } from "#components/usa-in-page-navigation/navigation.mjs";

// The navigation's title and links, and the headings its links jump to: each
// heading holds the anchor the script inserted.
const navigationItems = ".usa-in-page-nav__heading, .usa-in-page-nav__link";
const sectionHeadings =
  "main :is(h1, h2, h3, h4, h5, h6):has(> a.usa-anchor[id])";

/**
 * The title and every link are painted, unclipped, clear of each other and
 * inside the viewport, and the page does not scroll horizontally. The
 * viewport check runs last: text that overflows its link also leaves the
 * viewport, and the label check names that cause more precisely.
 */
export async function expectNavigationFits(page, variant) {
  const count = linkLabels[variant].length + 1;
  await expectLabelsFit(page, {
    selector: navigationItems,
    noun: "In-page navigation",
    count,
  });
  await expectInsideViewport(page, { selector: navigationItems, count });
}

/**
 * Every heading a link jumps to lies inside the viewport, text included, and
 * the page does not scroll horizontally. The label check does not fit here:
 * a heading's glyph boxes are taller than its line height (40px against
 * 37.44px for an h2 at 320px), so it would report clipping no one sees.
 */
export async function expectSectionsFit(page, variant) {
  await expectInsideViewport(page, {
    selector: sectionHeadings,
    count: linkLabels[variant].length,
  });
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    "In-page navigation page content must not require horizontal scrolling",
  ).toBeLessThanOrEqual(clientWidth);
}
