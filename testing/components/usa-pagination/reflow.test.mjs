import { describe } from "vitest";
import { test, expect } from "#components/usa-pagination/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectListsFit,
  expectShortListsFit,
} from "#components/usa-pagination/fit.mjs";
import {
  longLists,
  shortLists,
  shownItems,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Scenario: at 320px, where the arrows are hidden, measure every item each
 * pagination shows.
 * Expected: every page and overflow item stays inside the viewport without
 * clipping or overlap, and nothing scrolls horizontally.
 */
async function expectEveryItemFits(page, variant) {
  await page.setViewportSize(narrowViewport);
  await expectListsFit(page, {
    count: (await shownItems(page, variant)).length,
  });
}

/**
 * Scenario: at 320px, hide the test pattern's seven-item lists, then
 * measure the items of its single-page and four-page lists.
 * Expected: every page stays inside the viewport without clipping or
 * overlap, and nothing scrolls horizontally. The seven-item lists are
 * hidden so that their own overflow does not decide the scroll width.
 */
async function expectShortListsFitNarrow(page) {
  await page.setViewportSize(narrowViewport);
  await expectShortListsFit(page);
}

/**
 * Scenario: at 320px, measure the items of the test pattern's seven-item
 * lists.
 * Expected: every page and overflow item stays inside the viewport without
 * clipping or overlap, and nothing scrolls horizontally.
 */
async function expectLongListsFit(page) {
  await page.setViewportSize(narrowViewport);
  const shown = await shownItems(page, "test");
  await expectListsFit(page, {
    lists: longLists,
    count: shown.filter(({ nav }) => nav >= shortLists.count).length,
  });
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then measure every item at 1280px.
 * Expected: each item's text stays inside its item without clipping or
 * overlap.
 */
async function expectTextSpacingKeepsItemsReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectListsFit(page, {
    count: (await shownItems(page, variant)).length,
  });
}

describe("default variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("default");
      await expectEveryItemFits(page, "default");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectTextSpacingKeepsItemsReadable(page, "default");
  });
});

describe("unbounded variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("unbounded");
      await expectEveryItemFits(page, "unbounded");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectTextSpacingKeepsItemsReadable(page, "unbounded");
  });
});

describe("buttons variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("buttons");
      await expectEveryItemFits(page, "buttons");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectTextSpacingKeepsItemsReadable(page, "buttons");
  });
});

describe("spanish variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("spanish");
      await expectEveryItemFits(page, "spanish");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectTextSpacingKeepsItemsReadable(page, "spanish");
  });
});

describe("spanish-unbounded variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("spanish-unbounded");
      await expectEveryItemFits(page, "spanish-unbounded");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectTextSpacingKeepsItemsReadable(page, "spanish-unbounded");
  });
});

describe("test variant", () => {
  test("[PG-R01] The single-page and four-page lists fit inside the viewport at 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectShortListsFitNarrow(page);
  });

  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the test pattern's other lists.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] The seven-item lists fit inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("test");
      await expectLongListsFit(page);
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectTextSpacingKeepsItemsReadable(page, "test");
  });

  test("[PG-R02-narrow] Text spacing keeps the single-page and four-page lists readable at 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectShortListsFitNarrow(page);
  });
});

describe("test-elements variant", () => {
  /**
   * Scenario: at 320px, where the arrows are hidden, measure the seven items
   * of the pagination.
   * Expected: every item stays inside the viewport, so the first and last
   * pages and their focus outlines are not cut off.
   */
  test(
    "[PG-R01] Every item fits inside the viewport at 320px",
    { tags: ["PG-PAGE-LIST-CLIPPED"] },
    async ({ page, openPagination }) => {
      await openPagination("test-elements");
      await expectEveryItemFits(page, "test-elements");
    },
  );

  test("[PG-R02] Text spacing keeps every item readable at 1280px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectTextSpacingKeepsItemsReadable(page, "test-elements");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: widen each item to at least 120px, so the four-page list no
   * longer fits at 320px, then run the fit check.
   * Expected: the check rejects the items outside the viewport.
   */
  test("[PG-R01] A four-page list of wide items fails the fit check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await page.addStyleTag({
      content: ".usa-pagination__item { min-width: 120px !important; }",
    });
    await expect(expectShortListsFitNarrow(page)).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: fix each page link at 12px high with hidden overflow, then run
   * the text spacing check.
   * Expected: the check rejects text the page links clip.
   */
  test("[PG-R02] A page link of fixed height fails the text spacing check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await page.addStyleTag({
      content:
        ".usa-pagination__button { height: 12px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsItemsReadable(page, "default"),
    ).rejects.toThrow("Text is clipped by A");
  });
});
