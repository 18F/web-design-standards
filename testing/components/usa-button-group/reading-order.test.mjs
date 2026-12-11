import { describe } from "vitest";
import { test, expect } from "#components/usa-button-group/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";

/**
 * Inside every group, nested ones included, each item is shown right of or
 * below the item before it, and each top-level group sits below the one
 * before it, so the order on screen matches DOM order, the order assistive
 * technology reads.
 */
async function expectReadingOrderMatchesLayout(page) {
  await fontsSettled(page);
  const groups = await page
    .locator(".usa-button-group")
    .evaluateAll((lists) => {
      const box = (element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
      };
      return lists.map((list) => ({
        topLevel: !list.parentElement.closest(".usa-button-group"),
        box: box(list),
        items: [...list.children].map(box),
      }));
    });
  expect(groups.length, "Groups").toBeGreaterThan(0);
  for (const [index, { items }] of groups.entries()) {
    expect(items.length, `Group ${index + 1} items`).toBeGreaterThan(1);
    expectFlowOrder(items, { description: `Group ${index + 1}` });
  }
  expectFlowOrder(
    groups.filter(({ topLevel }) => topLevel).map(({ box }) => box),
    { description: "Top-level groups", stacked: true },
  );
}

describe("default variant", () => {
  test("[BG-O01] Controls are read in the order they are shown at 1280px", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await expectReadingOrderMatchesLayout(page);
  });

  test("[BG-O01] Controls are read in the order they are shown when they stack at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("default");
    await expectReadingOrderMatchesLayout(page);
  });
});

describe("segmented variant", () => {
  test("[BG-O01] Controls are read in the order they are shown at 1280px", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("segmented");
    await expectReadingOrderMatchesLayout(page);
  });

  test("[BG-O01] Controls are read in the order they are shown at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("segmented");
    await expectReadingOrderMatchesLayout(page);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-O01] Controls are read in the order they are shown at 1280px", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("text-wrapping");
    await expectReadingOrderMatchesLayout(page);
  });

  test("[BG-O01] Controls are read in the order they are shown at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("text-wrapping");
    await expectReadingOrderMatchesLayout(page);
  });
});

describe("nested variant", () => {
  test("[BG-O01] Controls are read in the order they are shown at 1280px", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("nested");
    await expectReadingOrderMatchesLayout(page);
  });

  test("[BG-O01] Controls are read in the order they are shown at 320px", async ({
    page,
    openButtonGroup,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButtonGroup("nested");
    await expectReadingOrderMatchesLayout(page);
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
   * Scenario: lay the default group out as a reversed row, so Continue is
   * shown left of Back while the DOM still reads Back first.
   * Expected: the reading order check rejects the item shown before the one
   * read before it.
   */
  test("[BG-O01] A group shown in reverse fails the reading order check", async ({
    page,
    openButtonGroup,
  }) => {
    await openButtonGroup("default");
    await page.addStyleTag({
      content: ".usa-button-group { flex-direction: row-reverse !important; }",
    });
    await expect(expectReadingOrderMatchesLayout(page)).rejects.toThrow(
      "Group 1: item 2 is neither right of nor below item 1",
    );
  });
});
