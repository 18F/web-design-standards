import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import {
  tabletViewport,
  viewports,
  wideViewport,
} from "#components/usa-identifier/assertions.mjs";
import {
  linksOf,
  requiredLinks,
} from "#components/usa-identifier/identifier.mjs";

/**
 * The identifier's parts in the order they are read: each logo, the domain,
 * the disclaimer, the required links list, the USA.gov text and its link.
 */
const parts = [
  ".usa-identifier__logo",
  ".usa-identifier__identity-domain",
  ".usa-identifier__identity-disclaimer",
  ".usa-identifier__required-links-list",
  ".usa-identifier__usagov-description",
  ".usa-identifier__section--usagov a",
].join(", ");

/**
 * The columns the required links take at each width the layout changes:
 * one column on phones, two from 640px and four from 1024px, which the
 * stylesheet fills down each column before the next.
 */
const columnLayouts = [
  { viewport: narrowViewport, columns: [7] },
  { viewport: tabletViewport, columns: [4, 3] },
  { viewport: wideViewport, columns: [2, 2, 2, 1] },
];

/**
 * Scenario: at 1280px and at 320px, measure the box of each part of the
 * identifier in the order the parts are read.
 * Expected: every part is found, each logo of `variant` and five more, and
 * each part sits entirely right of or below the one read before it: the
 * logos side by side, the domain beside or under them, then the
 * disclaimer, the required links list and the USA.gov text and link.
 */
async function expectPartsShownInReadingOrder(page, variant) {
  const logos = linksOf(variant).filter(({ kind }) => kind === "logo");
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(parts)
      .evaluateAll((elements) =>
        elements.map((part) => part.getBoundingClientRect().toJSON()),
      );
    expect(boxes, `Parts at ${viewport.width}px`).toHaveLength(
      logos.length + 5,
    );
    expectFlowOrder(boxes, { description: `Parts at ${viewport.width}px` });
  }
}

/**
 * Scenario: at 320px, 640px and 1280px, measure the box of each required
 * link in the order the links are read, splitting them into the columns the
 * layout takes at that width.
 * Expected: within each column every link sits entirely below the one read
 * before it, at the same left edge, and each column sits entirely right of
 * the one before it, so the links read down one column and then the next.
 */
async function expectRequiredLinksReadDownColumns(page) {
  for (const { viewport, columns } of columnLayouts) {
    await page.setViewportSize(viewport);
    const boxes = await page
      .locator(requiredLinks)
      .evaluateAll((elements) =>
        elements.map((link) => link.getBoundingClientRect().toJSON()),
      );
    expect(boxes, "Required links").toHaveLength(
      columns.reduce((sum, size) => sum + size, 0),
    );
    let start = 0;
    let previous;
    for (const [index, size] of columns.entries()) {
      const column = boxes.slice(start, start + size);
      const where = `Required links at ${viewport.width}px, column ${index + 1}`;
      expectFlowOrder(column, { description: where, stacked: true });
      const lefts = column.map(({ x }) => x);
      expect(
        Math.max(...lefts) - Math.min(...lefts),
        `${where} must share one left edge`,
      ).toBeLessThanOrEqual(1);
      if (previous)
        expect(
          Math.min(...lefts),
          `${where} must start right of column ${index}`,
        ).toBeGreaterThanOrEqual(
          Math.max(...previous.map(({ x, width }) => x + width)) - 1,
        );
      previous = column;
      start += size;
    }
  }
}

describe("default variant", () => {
  test("[ID-O01] The logo, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectPartsShownInReadingOrder(page, "default");
  });

  test("[ID-O02] Required links read down one, two and four columns at 320px, 640px and 1280px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectRequiredLinksReadDownColumns(page);
  });
});

describe("default-spanish variant", () => {
  test("[ID-O01] The logo, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectPartsShownInReadingOrder(page, "default-spanish");
  });

  test("[ID-O02] Required links read down one, two and four columns at 320px, 640px and 1280px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectRequiredLinksReadDownColumns(page);
  });
});

describe("multiple-logos variant", () => {
  test("[ID-O01] Both logos, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectPartsShownInReadingOrder(page, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-O01] Both logos, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectPartsShownInReadingOrder(page, "multiple-logos-spanish");
  });
});

describe("no-logos variant", () => {
  test("[ID-O01] The disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectPartsShownInReadingOrder(page, "no-logos");
  });

  test("[ID-O02] Required links read down one, two and four columns at 320px, 640px and 1280px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectRequiredLinksReadDownColumns(page);
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-O01] The disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectPartsShownInReadingOrder(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-O01] The logo, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectPartsShownInReadingOrder(page, "taxpayer-disclaimer");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-O01] The logo, the disclaimer and each section are shown in reading order at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectPartsShownInReadingOrder(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-O02] Required links read down one, two and four columns at 320px, 640px and 1280px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectRequiredLinksReadDownColumns(page);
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
   * Scenario: show the identifier's sections in reverse with a flex column,
   * then run the reading order check.
   * Expected: the check rejects the required links list, which is shown
   * above the disclaimer read before it.
   */
  test("[ID-O01] A reversed section order fails the reading order check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier { display: flex; flex-direction: column-reverse; }",
    });
    await expect(
      expectPartsShownInReadingOrder(page, "default"),
    ).rejects.toThrow(
      "Parts at 1280px: item 4 is neither right of nor below item 3",
    );
  });

  /**
   * Scenario: lay the required links out in a four-column grid, which fills
   * across each row before the next, then run the column check.
   * Expected: the check rejects the second link, which sits beside the
   * first rather than below it.
   */
  test("[ID-O02] A required links list laid out across rows fails the column check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        "@media (min-width: 1024px) { .usa-identifier__required-links-list { column-count: auto !important; display: grid !important; grid-template-columns: repeat(4, 1fr); } }",
    });
    await expect(expectRequiredLinksReadDownColumns(page)).rejects.toThrow(
      "Required links at 1280px, column 1: item 2 is not below item 1",
    );
  });
});
