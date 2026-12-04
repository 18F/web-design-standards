import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import { expectLevelsIndented } from "#components/usa-side-navigation/fit.mjs";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";
import { viewports } from "#components/usa-side-navigation/assertions.mjs";

/**
 * Scenario: at 1280px and at 320px, measure the box of each link in the
 * order the links are read.
 * Expected: each link sits entirely below the one read before it, nested
 * links right under their parent. Boxes, not labels, are compared, since the
 * stories repeat labels.
 */
async function expectLinksShownInReadingOrder(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(links)
      .evaluateAll((elements) =>
        elements.map((link) => link.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Links").toHaveLength(layouts[variant].length);
    expectFlowOrder(boxes, {
      description: `Links at ${viewport.width}px`,
      stacked: true,
    });
  }
}

/**
 * Scenario: at 1280px and at 320px, measure where each link's text starts.
 * Expected: links of one level start at the same place, and each deeper
 * level starts further right than the level above, so the indents show the
 * nesting the lists expose.
 */
async function expectLevelsIndentedInBothLayouts(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expectLevelsIndented(page, variant, `at ${viewport.width}px`);
  }
}

describe("default variant", () => {
  test("[SN-O01] Links are shown one per line in reading order at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectLinksShownInReadingOrder(page, "default");
  });
});

describe("one-level variant", () => {
  test("[SN-O01] Links are shown one per line in reading order at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectLinksShownInReadingOrder(page, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-O01] Links are shown one per line in reading order at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectLinksShownInReadingOrder(page, "two-levels");
  });

  test("[SN-O02] Each nested level is indented further than its parent at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectLevelsIndentedInBothLayouts(page, "two-levels");
  });
});

describe("three-levels variant", () => {
  test("[SN-O01] Links are shown one per line in reading order at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectLinksShownInReadingOrder(page, "three-levels");
  });

  test("[SN-O02] Each nested level is indented further than its parent at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectLevelsIndentedInBothLayouts(page, "three-levels");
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
   * Scenario: show the top-level items in reverse with a flex column, then
   * run the reading order check.
   * Expected: the check rejects the shown order.
   */
  test("[SN-O01] A list shown in reverse fails the reading order check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page.addStyleTag({
      content:
        ".usa-sidenav { display: flex; flex-direction: column-reverse; }",
    });
    await expect(
      expectLinksShownInReadingOrder(page, "three-levels"),
    ).rejects.toThrow("Links at 1280px: item 2 is not below item 1");
  });

  /**
   * Scenario: give grandchild links the child links' indent, then run the
   * indent check.
   * Expected: the check rejects level 3, which no longer starts further
   * right than level 2.
   */
  test("[SN-O02] A grandchild link at the child indent fails the indent check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page.addStyleTag({
      content:
        ".usa-sidenav__sublist .usa-sidenav__sublist a { padding-left: 2rem !important; }",
    });
    await expect(
      expectLevelsIndentedInBothLayouts(page, "three-levels"),
    ).rejects.toThrow(
      "Level 3 must start further right than level 2 at 1280px",
    );
  });
});
