import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectAriaOrder,
  expectReadingOrder,
} from "#support/reading-order.mjs";
import {
  fullViewport,
  items,
  trails,
  wrapViewport,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * The crumbs on each visual line of each example, at 1280px and at 480px.
 * The default trail and the metadata trail put the current page on its own
 * line at 1280px and wrap the links at 480px; the truncate trail keeps one
 * line and cuts it off.
 */
const linesAt = {
  default: { 1280: [3, 1], 480: [2, 1, 1] },
  truncate: { 1280: [4], 480: [4] },
  metadata: { 1280: [3, 1], 480: [2, 1, 1] },
};

/**
 * Scenario: at 1280px and at 480px, where the whole trail shows, group the
 * crumbs into visual lines and order them top to bottom and left to right.
 * Expected: each line holds the crumbs the layout puts there, and the shown
 * order is the order the crumbs are read, from Home to the current page.
 */
async function expectCrumbsShownInReadingOrder(page, variant) {
  for (const viewport of [fullViewport, wrapViewport]) {
    await page.setViewportSize(viewport);
    await expectReadingOrder(page.locator(items), {
      count: 4,
      lines: linesAt[variant][viewport.width],
    });
  }
}

/**
 * Scenario: at 1280px and at 320px, where only the parent link shows, read
 * the breadcrumb's accessibility tree.
 * Expected: it reads Home, each link below it, then the current page, so a
 * screen reader still hears the whole trail in order.
 */
async function expectTrailReadInOrder(page, variant) {
  const { links, current } = trails[variant];
  for (const viewport of [fullViewport, narrowViewport]) {
    await page.setViewportSize(viewport);
    await expectAriaOrder(page.locator("nav.usa-breadcrumb"), [
      ...links,
      current,
    ]);
  }
}

describe("default variant", () => {
  test("[BC-O01] Crumbs are shown in reading order at 1280px and 480px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectCrumbsShownInReadingOrder(page, "default");
  });

  test("[BC-O02] The trail is read from Home to the current page at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectTrailReadInOrder(page, "default");
  });
});

describe("truncate variant", () => {
  test("[BC-O01] Crumbs are shown in reading order at 1280px and 480px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectCrumbsShownInReadingOrder(page, "truncate");
  });

  test("[BC-O02] The trail is read from Home to the current page at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectTrailReadInOrder(page, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-O01] Crumbs are shown in reading order at 1280px and 480px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectCrumbsShownInReadingOrder(page, "metadata");
  });

  test("[BC-O02] The trail is read from Home to the current page at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectTrailReadInOrder(page, "metadata");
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
   * Scenario: make the truncate list a flex row and show Home last with the
   * order property, then run the shown order check.
   * Expected: the check rejects the line, which no longer shows the crumbs
   * in the order they are read.
   */
  test("[BC-O01] Home shown at the end of the trail fails the shown order check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list { display: flex !important; } .usa-breadcrumb__list-item:first-child { order: 1; }",
    });
    await expect(
      expectCrumbsShownInReadingOrder(page, "truncate"),
    ).rejects.toThrow("Blocks must be shown in the order they are read");
  });

  /**
   * Scenario: move the Home item to the end of the list, then run the read
   * order check.
   * Expected: the check rejects "Federal Contracting", which the tree now
   * reads before Home.
   */
  test("[BC-O02] Home moved to the end of the list fails the read order check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(".usa-breadcrumb__list")
      .evaluate((list) => list.append(list.firstElementChild));
    await expect(expectTrailReadInOrder(page, "default")).rejects.toThrow(
      "Federal Contracting must follow the part before it",
    );
  });
});
