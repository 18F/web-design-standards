import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import { examples, segments } from "#components/usa-step-indicator/steps.mjs";

const viewports = [desktopContext.viewport, narrowViewport];

const boxOf = (locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().toJSON());

/** Sub-pixel rounding allowed where one box meets the next. */
const edgeTolerance = 1;

/**
 * Asserts that each of `boxes` (in reading order) sits entirely to the right
 * of the one before it and shares part of its vertical range, so the boxes
 * form one row read left to right. Every problem is reported, labelled with
 * `description`.
 */
function expectLeftToRight(boxes, description) {
  const problems = [];
  for (let index = 1; index < boxes.length; index += 1) {
    const previous = boxes[index - 1];
    const current = boxes[index];
    if (current.x < previous.x + previous.width - edgeTolerance)
      problems.push(
        `${description}: item ${index + 1} is not right of item ${index}`,
      );
    if (
      current.y >= previous.y + previous.height - edgeTolerance ||
      previous.y >= current.y + current.height - edgeTolerance
    )
      problems.push(
        `${description}: item ${index + 1} is not on the row of item ${index}`,
      );
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/**
 * Scenario: at 1280px and at 320px, measure the box of each segment in the
 * order the segments are read.
 * Expected: each segment sits entirely to the right of the one read before
 * it, on the same row, so the bars, counters and labels run left to right in
 * step order.
 */
async function expectSegmentsShownInReadingOrder(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(segments)
      .evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Segments").toHaveLength(examples[variant].steps.length);
    expectLeftToRight(boxes, `Segments at ${viewport.width}px`);
  }
}

/**
 * Scenario: at 1280px and at 320px, measure the segment list, the heading,
 * the heading's step numbers and its step label, and read the accessibility
 * tree.
 * Expected: the heading is shown entirely below the segment list, and its
 * step numbers are shown before its label, the order in which the tree reads
 * the list, then the heading.
 */
async function expectHeadingShownAfterSegments(page) {
  const indicator = page.locator(".usa-step-indicator");
  await expectAriaOrder(indicator, ["- list:", "- heading"]);
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    expectFlowOrder(
      [
        await boxOf(indicator.locator(".usa-step-indicator__segments")),
        await boxOf(indicator.locator(".usa-step-indicator__heading")),
      ],
      { description: `List and heading at ${viewport.width}px`, stacked: true },
    );
    expectFlowOrder(
      [
        await boxOf(indicator.locator(".usa-step-indicator__heading-counter")),
        await boxOf(indicator.locator(".usa-step-indicator__heading-text")),
      ],
      { description: `Heading parts at ${viewport.width}px` },
    );
  }
}

describe("default variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectSegmentsShownInReadingOrder(page, "default");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectSegmentsShownInReadingOrder(page, "center-counters-sm");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters-sm");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("center-counters variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectSegmentsShownInReadingOrder(page, "center-counters");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-counters");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("center-no-labels variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await expectSegmentsShownInReadingOrder(page, "center-no-labels");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center-no-labels");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("center variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectSegmentsShownInReadingOrder(page, "center");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("center");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("counters-sm variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectSegmentsShownInReadingOrder(page, "counters-sm");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters-sm");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("counters variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectSegmentsShownInReadingOrder(page, "counters");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("counters");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("no-labels variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await expectSegmentsShownInReadingOrder(page, "no-labels");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("no-labels");
    await expectHeadingShownAfterSegments(page);
  });
});

describe("short variant", () => {
  test("[SI-O01] Segments are shown left to right in reading order at 1280px and 320px", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectSegmentsShownInReadingOrder(page, "short");
  });

  test("[SI-O02] The heading is shown below the segments with its numbers first", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("short");
    await expectHeadingShownAfterSegments(page);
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
   * Scenario: lay the default story's segments out right to left with
   * row-reverse, so they are shown in the opposite order to the one read.
   * Expected: the segment order check reports the second segment left of the
   * first.
   */
  test("[SI-O01] A segment list reversed by CSS fails the segment order check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content:
        ".usa-step-indicator__segments { flex-direction: row-reverse !important; }",
    });
    await expect(
      expectSegmentsShownInReadingOrder(page, "default"),
    ).rejects.toThrow(/Segments at 1280px: item 2 is not right of item 1/);
  });

  /**
   * Scenario: stack the default story's segments in a column, so each one is
   * shown below the one read before it.
   * Expected: the segment order check reports the second segment off the
   * first one's row.
   */
  test("[SI-O01] A segment list stacked in a column fails the segment order check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content:
        ".usa-step-indicator__segments { flex-direction: column !important; }",
    });
    await expect(
      expectSegmentsShownInReadingOrder(page, "default"),
    ).rejects.toThrow(/Segments at 1280px: item 2 is not on the row of item 1/);
  });

  /**
   * Scenario: lay the default story out in reverse with column-reverse, so
   * the heading is shown above the segments.
   * Expected: the heading order check reports the heading not below the
   * list.
   */
  test("[SI-O02] A heading moved above the segments fails the heading order check", async ({
    page,
    openStepIndicator,
  }) => {
    await openStepIndicator("default");
    await page.addStyleTag({
      content:
        ".usa-step-indicator { display: flex !important; flex-direction: column-reverse !important; }",
    });
    await expect(expectHeadingShownAfterSegments(page)).rejects.toThrow(
      /List and heading at 1280px: item 2 is not below item 1/,
    );
  });
});
