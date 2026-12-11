import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  itemText,
  itemTextCount,
  layouts,
  links,
} from "#components/usa-collection/collection.mjs";

/**
 * Every title link, text part and picture stays inside the viewport; each
 * title link's and text part's text is painted, unclipped and inside its
 * element, they do not overlap and nothing scrolls horizontally.
 */
export async function expectCollectionFits(page, variant) {
  const selector = `${links}, ${itemText}`;
  const count = layouts[variant].length + itemTextCount(variant);
  const pictures = layouts[variant].filter(({ picture }) => picture).length;
  await expectInsideViewport(page, {
    selector: `${selector}, .usa-collection__img`,
    count: count + pictures,
  });
  await expectLabelsFit(page, { selector, noun: "Collection", count });
}

/** Makes every title long enough to wrap onto several lines at 320px. */
export async function lengthenTitles(page) {
  await page.locator(links).evaluateAll((elements) => {
    for (const link of elements)
      link.textContent = `${link.textContent.trim()} with a title long enough to wrap across several lines on a narrow screen`;
  });
  await fontsSettled(page);
}
