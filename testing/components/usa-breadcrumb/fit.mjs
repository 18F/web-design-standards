import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  items,
  links,
  parentLink,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * From 480px wide every item, the current page included, and its text stay
 * inside the viewport; each item's text is painted, unclipped and inside its
 * item, items do not overlap and nothing scrolls horizontally.
 */
export async function expectFullTrailFits(page) {
  await expectInsideViewport(page, { selector: items, count: 4 });
  await expectLabelsFit(page, {
    selector: items,
    noun: "Breadcrumb",
    count: 4,
  });
}

/**
 * Below 480px wide the parent link and its text stay inside the viewport,
 * painted and unclipped, and nothing scrolls horizontally.
 */
export async function expectCollapsedTrailFits(page) {
  await expectInsideViewport(page, { selector: parentLink, count: 1 });
  await expectLabelsFit(page, {
    selector: parentLink,
    noun: "Breadcrumb",
    count: 1,
  });
}

/**
 * Makes every link label and the current page long enough to wrap onto
 * several lines at 320px.
 */
export async function lengthenLabels(page) {
  await page
    .locator(`${links} span, ${items}:last-child > span`)
    .evaluateAll((elements) => {
      for (const span of elements)
        span.textContent = `${span.textContent.trim()} with a title long enough to wrap across several lines on a narrow screen`;
    });
  await fontsSettled(page);
}

/**
 * The repair the truncate example needs: its list wraps between crumbs, as
 * the default list does, instead of cutting the trail off.
 */
export const wrappingTruncateCss =
  ".usa-breadcrumb--truncate .usa-breadcrumb__list { white-space: normal !important; overflow: visible !important; } .usa-breadcrumb--truncate .usa-breadcrumb__list-item { display: inline-block !important; }";
