import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import {
  alerts,
  textBlocks,
  viewports,
} from "#components/usa-site-alert/site-alert.mjs";

/**
 * Scenario: at 1280px and at 320px, measure the box of each block of text in
 * the site alert in the order it is read, then the page heading that follows
 * the site alert.
 * Expected: each block sits entirely below the one read before it, and the
 * page content starts below the site alert.
 */
async function expectBlocksShownInReadingOrder(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(`${textBlocks}, main h1`)
      .evaluateAll((elements) =>
        elements.map((block) => block.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Blocks").toHaveLength(alerts[variant].blocks.length + 1);
    expectFlowOrder(boxes, {
      description: `Blocks at ${viewport.width}px`,
      stacked: true,
    });
  }
}

describe("default variant", () => {
  test("[SA-O01] The heading, message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectBlocksShownInReadingOrder(page, "default");
  });
});

describe("info variant", () => {
  test("[SA-O01] The heading, message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectBlocksShownInReadingOrder(page, "info");
  });
});

describe("emergency variant", () => {
  test("[SA-O01] The heading, message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectBlocksShownInReadingOrder(page, "emergency");
  });
});

describe("emergency-list variant", () => {
  test("[SA-O01] The heading, message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectBlocksShownInReadingOrder(page, "emergency-list");
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-O01] The message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectBlocksShownInReadingOrder(page, "emergency-no-header");
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-O01] The message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectBlocksShownInReadingOrder(page, "emergency-no-icon");
  });
});

describe("emergency-slim variant", () => {
  test("[SA-O01] The message and page content are shown in reading order at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectBlocksShownInReadingOrder(page, "emergency-slim");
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
   * Scenario: show the heading below the message list with a reversed flex
   * column, then run the reading order check.
   * Expected: the check rejects the shown order.
   */
  test("[SA-O01] A heading shown below its message fails the reading order check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.addStyleTag({
      content:
        ".usa-site-alert .usa-alert__body { display: flex !important; flex-direction: column-reverse !important; }",
    });
    await expect(
      expectBlocksShownInReadingOrder(page, "emergency-list"),
    ).rejects.toThrow("Blocks at 1280px: item 2 is not below item 1");
  });

  /**
   * Scenario: pin the site alert to the bottom of the window, over the page
   * content, then run the reading order check.
   * Expected: the check rejects the page heading, which no longer starts
   * below the site alert.
   */
  test("[SA-O01] A site alert pinned below the page content fails the reading order check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await page.addStyleTag({
      content:
        ".usa-site-alert { position: fixed; bottom: 0; left: 0; right: 0; }",
    });
    await expect(
      expectBlocksShownInReadingOrder(page, "default"),
    ).rejects.toThrow("Blocks at 1280px: item 3 is not below item 2");
  });
});
