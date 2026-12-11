import { describe } from "vitest";
import { test, expect } from "#components/usa-icon/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";

/** The gallery's filter label, its count and hint, and each tile. */
const galleryBlocks = (page) =>
  page.locator("#icon-example :is(label, p, .icon-example)");

/**
 * The sizes story's paragraphs, the table caption, its header row and each
 * size's row.
 */
const sizesBlocks = (page) => page.locator("#icon-example :is(p, caption, tr)");

/**
 * Scenario: group the gallery's label, count and tiles into the lines they
 * are shown on.
 * Expected: the label and the count each take a line, then the 243 tiles
 * fill lines of `perLine`, and reading the lines top to bottom and left to
 * right gives the order they are read in.
 */
const expectGalleryInReadingOrder = (page, perLine) =>
  expectReadingOrder(galleryBlocks(page), {
    count: 245,
    lines: [1, 1, ...Array.from({ length: 243 / perLine }, () => perLine)],
  });

/**
 * Scenario: group the sizes story's paragraphs, caption and table rows into
 * the lines they are shown on.
 * Expected: each takes its own line, shown top to bottom in the order they
 * are read.
 */
const expectSizesInReadingOrder = (page) =>
  expectReadingOrder(sizesBlocks(page), {
    count: 11,
    lines: Array.from({ length: 11 }, () => 1),
  });

describe("default variant", () => {
  test("[IC-O01] The gallery is shown in reading order at 1280px, three tiles to a line", async ({
    page,
    openIcon,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openIcon("default");
    await expectGalleryInReadingOrder(page, 3);
  });

  test("[IC-O01-narrow] The gallery is shown in reading order at 320px, one tile to a line", async ({
    page,
    openIcon,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openIcon("default");
    await expectGalleryInReadingOrder(page, 1);
  });
});

describe("sizes variant", () => {
  test("[IC-O01] The paragraphs and table rows are shown in reading order", async ({
    page,
    openIcon,
  }) => {
    await openIcon("sizes");
    await expectSizesInReadingOrder(page);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the first tile gets `order: 1`, so it is shown last.
   * Expected: the reading order check rejects the tile shown out of order.
   */
  test(
    "[IC-O01] A tile shown out of order fails the reading order check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openIcon("default");
      await page.addStyleTag({
        content: ".icon-example:first-child { order: 1; }",
      });
      await expect(expectGalleryInReadingOrder(page, 3)).rejects.toThrow(
        /Blocks must be shown in the order they are read/,
      );
    },
  );

  /**
   * Scenario: the sizes table's caption is placed below the table.
   * Expected: the reading order check rejects the caption shown after the
   * rows.
   */
  test(
    "[IC-O01] A caption shown below its table fails the reading order check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("sizes");
      await page.addStyleTag({
        content: "#icon-example caption { caption-side: bottom; }",
      });
      await expect(expectSizesInReadingOrder(page)).rejects.toThrow(
        /Blocks must be shown in the order they are read/,
      );
    },
  );
});
