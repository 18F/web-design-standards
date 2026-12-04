import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import {
  labels,
  links,
  viewports,
} from "#components/usa-summary-box/summary-box.mjs";

/** The box of each element at `selector`, in DOM order. */
const boxesOf = (page, selector) =>
  page
    .locator(selector)
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    );

/**
 * Scenario: at 1280px and at 320px, measure the box of the heading and of
 * each list item in the order they are read.
 * Expected: each sits entirely below the one read before it.
 */
async function expectBlocksShownInReadingOrder(page) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await boxesOf(
      page,
      ".usa-summary-box__heading, .usa-summary-box li",
    );
    expect(boxes, "Heading and items").toHaveLength(5);
    expectFlowOrder(boxes, {
      description: `Summary box at ${viewport.width}px`,
      stacked: true,
    });
  }
}

/**
 * Scenario: at 1280px and at 320px, measure the box of each link in the order
 * the links are read.
 * Expected: each link sits to the right of or below the one read before it,
 * so the two links in one sentence are shown in the order they are read.
 */
async function expectLinksShownInReadingOrder(page) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await boxesOf(page, links);
    expect(boxes, "Links").toHaveLength(labels.length);
    expectFlowOrder(boxes, { description: `Links at ${viewport.width}px` });
  }
}

describe("default variant", () => {
  test("[SB-O01] The heading and items are shown top to bottom in reading order at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectBlocksShownInReadingOrder(page);
  });

  test("[SB-O02] Links are shown in reading order at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectLinksShownInReadingOrder(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: show the items in reverse with a flex column, then run the
   * reading order check.
   * Expected: the check rejects the second item, now shown above the first.
   */
  test("[SB-O01] A list shown in reverse fails the reading order check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box .usa-list { display: flex; flex-direction: column-reverse; }",
    });
    await expect(expectBlocksShownInReadingOrder(page)).rejects.toThrow(
      "Summary box at 1280px: item 3 is not below item 2",
    );
  });

  /**
   * Scenario: float the "hypothermia" link to the start of its line, ahead
   * of "frostbite", then run the link order check.
   * Expected: the check rejects the fourth link, now shown left of the third.
   */
  test("[SB-O02] A link floated ahead of the one before it fails the link order check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li:nth-child(3) .usa-summary-box__link:last-child { float: left; }",
    });
    await expect(expectLinksShownInReadingOrder(page)).rejects.toThrow(
      "Links at 1280px: item 4 is neither right of nor below item 3",
    );
  });
});
