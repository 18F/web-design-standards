import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import {
  arrowsHidden,
  longLists,
  navs,
  shortLists,
  shownItems,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Every item the layout shows in `lists`, overflow items included, stays
 * inside the viewport; each item's text is painted, unclipped and inside its
 * item, items do not overlap and nothing scrolls horizontally. Below the
 * tablet breakpoint the arrows are hidden, so only the other items count.
 * `count` is the number of shown items.
 */
export async function expectListsFit(page, { lists = navs, count }) {
  const hidden = await arrowsHidden(page);
  const selector = `:is(${lists}) .usa-pagination__item${hidden ? ":not(.usa-pagination__arrow)" : ""}`;
  await expectInsideViewport(page, { selector, count });
  await expectLabelsFit(page, { selector, noun: "Pagination", count });
}

/**
 * Hides the test pattern's seven-item lists, so that their own overflow does
 * not decide the scroll width, and expects its single-page and four-page
 * lists to fit as expectListsFit describes. The seven-item lists are shown
 * again afterwards.
 */
export async function expectShortListsFit(page) {
  const style = await page.addStyleTag({
    content: `${longLists} { display: none !important; }`,
  });
  try {
    await expectListsFit(page, {
      lists: shortLists.selector,
      count: (await shownItems(page, "test", { navCount: shortLists.count }))
        .length,
    });
  } finally {
    await style.evaluate((element) => element.remove());
  }
}
