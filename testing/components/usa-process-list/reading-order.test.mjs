import { describe } from "vitest";
import { test, expect } from "#components/usa-process-list/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import { stepCircles } from "#components/usa-process-list/fit.mjs";

/**
 * The steps stack top to bottom in DOM order, and within and across them each
 * number circle, then the title, description and any nested list of its step,
 * is shown right of or below the box before it, so the reading order matches
 * the order they are shown in.
 */
async function expectStepsShownInReadingOrder(page) {
  const circles = await stepCircles(page);
  const steps = await page
    .locator(".usa-process-list > li")
    .evaluateAll((items) =>
      items.map((item) => ({
        box: item.getBoundingClientRect().toJSON(),
        parts: [...item.children].map((child) =>
          child.getBoundingClientRect().toJSON(),
        ),
      })),
    );
  expect(steps.length, "Step count").toBe(3);
  expectFlowOrder(
    steps.map(({ box }) => box),
    { description: "Steps", stacked: true },
  );
  expectFlowOrder(
    steps.flatMap(({ parts }, index) => {
      const { left, top, width, height } = circles[index];
      return [{ x: left, y: top, width, height }, ...parts];
    }),
    { description: "Numbers and step content" },
  );
}

describe("default variant", () => {
  /**
   * Scenario: the 1280px desktop layout.
   * Expected: DOM order, which screen readers follow, matches the visual
   * order of the numbers, titles, descriptions and nested list.
   */
  test("[PL-O01] Numbers and step content read in the order they are shown at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectStepsShownInReadingOrder(page);
  });

  test("[PL-O01] Numbers and step content read in the order they are shown at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await expectStepsShownInReadingOrder(page);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-O01] Numbers and step content read in the order they are shown at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectStepsShownInReadingOrder(page);
  });

  test("[PL-O01] Numbers and step content read in the order they are shown at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("custom-sizing");
    await expectStepsShownInReadingOrder(page);
  });
});

describe("no-text variant", () => {
  test("[PL-O01] Numbers and step titles read in the order they are shown at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectStepsShownInReadingOrder(page);
  });

  test("[PL-O01] Numbers and step titles read in the order they are shown at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("no-text");
    await expectStepsShownInReadingOrder(page);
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
   * Scenario: the default list is laid out as a reversed flex column, so its
   * steps are shown bottom to top.
   * Expected: the reading order check rejects the second step shown above the
   * first.
   */
  test("[PL-O01] A list whose steps are shown in reverse order fails the reading order check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page.addStyleTag({
      content:
        ".usa-process-list { display: flex !important; flex-direction: column-reverse !important; }",
    });
    await expect(expectStepsShownInReadingOrder(page)).rejects.toThrow(
      "Steps: item 2 is not below item 1",
    );
  });

  /**
   * Scenario: the default circles move to the right edge of the list, beside
   * the end of each title.
   * Expected: the reading order check rejects a title shown neither right of
   * nor below the number read before it.
   */
  test("[PL-O01] A number shown after its title fails the reading order check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page.addStyleTag({
      content:
        ".usa-process-list__item::before { left: auto !important; right: 0 !important; }",
    });
    await expect(expectStepsShownInReadingOrder(page)).rejects.toThrow(
      "Numbers and step content: item 2 is neither right of nor below item 1",
    );
  });
});
