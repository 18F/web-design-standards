import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import { alerts, alertText, textCount } from "#components/usa-alert/alerts.mjs";
import { viewports } from "#components/usa-alert/assertions.mjs";
import { expectListLevelsIndented } from "#components/usa-alert/fit.mjs";

/**
 * The text blocks an example shows: on the Test page the paragraph holding
 * the issue link, above the alert, then each alert's heading, text and list.
 */
const shownText = `#alert-example > p, ${alertText}`;

/**
 * Scenario: at 1280px and at 320px, measure the box of each text block in
 * the order it is read: on the Test page the issue paragraph, then the
 * alert's heading, text and list.
 * Expected: each sits entirely below the one read before it, so the heading
 * is seen first, as it is read first, and each paragraph holding a link is
 * seen in the order Tab reaches its link.
 */
async function expectTextShownInReadingOrder(page, variant) {
  // Each link before the alert's own sits in a paragraph above the alert.
  const count = textCount(variant) + alerts[variant].links.length - 1;
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(shownText)
      .evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Text blocks").toHaveLength(count);
    expectFlowOrder(boxes, {
      description: `Text at ${viewport.width}px`,
      stacked: true,
    });
  }
}

/**
 * Scenario: at 1280px and at 320px, measure where each list item's text
 * starts on the Test page.
 * Expected: items of one level start at the same place, and each deeper
 * level starts further right than the level above, so the indents show the
 * nesting the lists expose.
 */
async function expectListLevelsIndentedInBothLayouts(page) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expectListLevelsIndented(page, `at ${viewport.width}px`);
  }
}

describe("emergency variant", () => {
  test("[AL-O01] The heading and then the text are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectTextShownInReadingOrder(page, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-O01] The heading and then the text are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectTextShownInReadingOrder(page, "error");
  });
});

describe("info variant", () => {
  test("[AL-O01] The heading and then the text are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectTextShownInReadingOrder(page, "info");
  });
});

describe("success variant", () => {
  test("[AL-O01] The heading and then the text are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectTextShownInReadingOrder(page, "success");
  });
});

describe("warning variant", () => {
  test("[AL-O01] The heading and then the text are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectTextShownInReadingOrder(page, "warning");
  });
});

describe("test variant", () => {
  test("[AL-O01] The issue paragraph, text and list are shown in reading order at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectTextShownInReadingOrder(page, "test");
  });

  test("[AL-O02] Each nested list level is indented further than its parent at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectListLevelsIndentedInBothLayouts(page);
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
   * Scenario: show the error alert's heading below its text with a reversed
   * flex column, then run the reading order check.
   * Expected: the check rejects the shown order.
   */
  test("[AL-O01] A heading shown below its text fails the reading order check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content:
        ".usa-alert__body { flex-direction: column-reverse !important; }",
    });
    await expect(expectTextShownInReadingOrder(page, "error")).rejects.toThrow(
      "Text at 1280px: item 2 is not below item 1",
    );
  });

  /**
   * Scenario: on the Test page, show the alert above the issue paragraph
   * with a reversed flex column, then run the reading order check.
   * Expected: the check rejects the alert's text, shown above the paragraph
   * read before it.
   */
  test("[AL-O01] An issue paragraph shown below the alert fails the reading order check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page.addStyleTag({
      content:
        "#alert-example { display: flex !important; flex-direction: column-reverse !important; }",
    });
    await expect(expectTextShownInReadingOrder(page, "test")).rejects.toThrow(
      "Text at 1280px: item 2 is not below item 1",
    );
  });

  /**
   * Scenario: on the Test page, remove the indent of the nested lists, then
   * run the indent check.
   * Expected: the check rejects level 2, which no longer starts further
   * right than level 1.
   */
  test("[AL-O02] A nested list without an indent fails the indent check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page.addStyleTag({
      content:
        ".usa-alert__body .usa-list :is(ul, ol) { padding-left: 0 !important; }",
    });
    await expect(expectListLevelsIndentedInBothLayouts(page)).rejects.toThrow(
      "Level 2 must start further right than level 1 at 1280px",
    );
  });
});
