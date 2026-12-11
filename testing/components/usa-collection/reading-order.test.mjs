import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import { viewports } from "#components/usa-collection/assertions.mjs";
import { items, layouts } from "#components/usa-collection/collection.mjs";

/**
 * Scenario: at 1280px and at 320px, measure the box of each item in the
 * order the items are read.
 * Expected: each item sits entirely below the one read before it.
 */
async function expectItemsStacked(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(items)
      .evaluateAll((elements) =>
        elements.map((item) => item.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Items").toHaveLength(layouts[variant].length);
    expectFlowOrder(boxes, {
      description: `Items at ${viewport.width}px`,
      stacked: true,
    });
  }
}

/**
 * Scenario: at 1280px and at 320px, measure each item's parts in the order
 * they are read.
 * Expected: the picture or date sits left of or above the item's text; the
 * title, description and lists stack top to bottom; each list's entries
 * run left to right, wrapping downward; a date's month sits above its day.
 */
async function expectPartsInReadingOrder(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const measured = await page.locator(items).evaluateAll((elements) =>
      elements.map((item) => {
        const box = (element) => element.getBoundingClientRect().toJSON();
        const all = (selector) => [...item.querySelectorAll(selector)].map(box);
        return {
          lead: all(
            ".usa-collection__img, .usa-collection__calendar-date, .usa-collection__body",
          ),
          text: all(
            ".usa-collection__heading, .usa-collection__description, .usa-collection__meta",
          ),
          lists: [...item.querySelectorAll(".usa-collection__meta")].map(
            (list) => [...list.children].map(box),
          ),
          calendar: all(
            ".usa-collection__calendar-date-month, .usa-collection__calendar-date-day",
          ),
        };
      }),
    );
    expect(measured, "Items").toHaveLength(layouts[variant].length);
    for (const [index, parts] of measured.entries()) {
      const item = `Item ${index + 1} at ${viewport.width}px`;
      const { picture, date, details, topics } = layouts[variant][index];
      expect(parts.lead, `${item} picture, date and text parts`).toHaveLength(
        picture || date ? 2 : 1,
      );
      expectFlowOrder(parts.lead, { description: `${item} picture or date` });
      expectFlowOrder(parts.text, {
        description: `${item} text`,
        stacked: true,
      });
      expect(
        parts.lists.map((entries) => entries.length),
        `${item} list entries`,
      ).toEqual([details, topics].filter(Boolean).map(({ length }) => length));
      for (const entries of parts.lists)
        expectFlowOrder(entries, { description: `${item} list` });
      expectFlowOrder(parts.calendar, {
        description: `${item} date`,
        stacked: true,
      });
    }
  }
}

describe("default variant", () => {
  test("[CL-O01] Items are shown top to bottom in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectItemsStacked(page, "default");
  });

  test("[CL-O02] Each item shows its title, description and lists in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectPartsInReadingOrder(page, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-O01] Items are shown top to bottom in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectItemsStacked(page, "fancy-date");
  });

  test("[CL-O02] Each item shows its date, title and description in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectPartsInReadingOrder(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-O01] Items are shown top to bottom in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectItemsStacked(page, "media");
  });

  test("[CL-O02] Each item shows its picture, title, description and lists in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectPartsInReadingOrder(page, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-O01] Items are shown top to bottom in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectItemsStacked(page, "only-headers");
  });

  test("[CL-O02] Each item shows its title and source in reading order at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectPartsInReadingOrder(page, "only-headers");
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
   * Scenario: show the items in reverse with a flex column, then run the
   * item order check.
   * Expected: the check rejects the shown order.
   */
  test("[CL-O01] A collection shown in reverse fails the item order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content:
        ".usa-collection { display: flex; flex-direction: column-reverse; }",
    });
    await expect(expectItemsStacked(page, "default")).rejects.toThrow(
      "Items at 1280px: item 2 is not below item 1",
    );
  });

  /**
   * Scenario: show each picture after the item's text with a row-reverse
   * flex item, then run the part order check.
   * Expected: the check rejects the first item, whose picture now sits right
   * of its text.
   */
  test("[CL-O02] A picture shown after its text fails the part order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await page.addStyleTag({
      content:
        ".usa-collection__item { display: flex; flex-direction: row-reverse; }",
    });
    await expect(expectPartsInReadingOrder(page, "media")).rejects.toThrow(
      "Item 1 at 1280px picture or date: item 2 is neither right of nor below item 1",
    );
  });

  /**
   * Scenario: show the day above the month in each date with a
   * column-reverse flex time, then run the part order check.
   * Expected: the check rejects the first date.
   */
  test("[CL-O02] A day shown above its month fails the part order check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await page.addStyleTag({
      content:
        ".usa-collection__calendar-date time { display: flex; flex-direction: column-reverse; }",
    });
    await expect(expectPartsInReadingOrder(page, "fancy-date")).rejects.toThrow(
      "Item 1 at 1280px date: item 2 is not below item 1",
    );
  });
});
