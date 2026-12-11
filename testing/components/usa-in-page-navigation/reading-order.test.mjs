import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  linkLabels,
  navLinks,
  titleHeading,
} from "#components/usa-in-page-navigation/navigation.mjs";

const example = (page) => page.locator("#in-page-navigation-example");

/**
 * Scenario: read the accessibility tree of the example in order.
 * Expected: the navigation landmark, its title and its links come first, the
 * links in the order the page shows them, and then each section heading in
 * the same order as its link. The variant's labels are all different, so the
 * first occurrence of each is the one the order describes.
 */
async function expectLinksThenSectionsInOrder(page, variant) {
  const labels = linkLabels[variant];
  expect(new Set(labels).size, "Distinct link labels").toBe(labels.length);
  await expectAriaOrder(example(page), [
    'navigation "On this page"',
    'heading "On this page"',
    ...labels.map((label) => `link "${label}"`),
    ...labels.map((label) => `heading "${label}"`),
  ]);
}

/**
 * Scenario: read the shown position of the title and each link.
 * Expected: each is shown entirely below the one before it in the document,
 * so the stacked list reads top to bottom in document order.
 */
async function expectNavigationStacksInOrder(page, variant) {
  const items = [titleHeading(page), ...(await navLinks(page).all())];
  expect(items.length, "Title and links").toBe(linkLabels[variant].length + 1);
  const boxes = [];
  for (const item of items) {
    const box = await item.boundingBox();
    expect(box, "Each navigation item must be rendered").not.toBeNull();
    boxes.push(box);
  }
  expectFlowOrder(boxes, { description: "Navigation", stacked: true });
}

describe("default variant", () => {
  test("[IP-O01] The title and links read before the sections in the same order", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectLinksThenSectionsInOrder(page, "default");
  });

  test("[IP-O02] The title and links are shown top to bottom in document order", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectNavigationStacksInOrder(page, "default");
  });
});

describe("custom header selector variant", () => {
  test("[IP-O01] The title and links read before the sections in the same order", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectLinksThenSectionsInOrder(page, "custom-header-selector");
  });
});

describe("nested headers variant", () => {
  test("[IP-O02] The title and links are shown top to bottom in document order", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectNavigationStacksInOrder(page, "nested-headers");
  });
});

/**
 * Negative controls break the order of the default page one way each and
 * prove the order checks reject it.
 * Scenario: the default page with its links reordered in the DOM, or shown
 * in reverse.
 * Expected: the reading order or flow order check names the out-of-order
 * link.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: move the last list item to the start of the link list, then
   * read the tree.
   * Expected: the reading order check rejects the moved last link, which now
   * reads before the links it follows on the page.
   */
  test("[IP-O01] A link moved to the top of the list fails the reading order check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page
      .locator(".usa-in-page-nav__list")
      .evaluate((list) => list.prepend(list.lastElementChild));
    await expect(
      expectLinksThenSectionsInOrder(page, "default"),
    ).rejects.toThrow(/link "Vitae ligula" must follow/);
  });

  /**
   * Scenario: show the link list in reverse with flex column-reverse, then
   * read the shown positions.
   * Expected: the flow order check rejects the second link, shown above the
   * first.
   */
  test("[IP-O02] A list shown in reverse fails the flow order check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__list { display: flex !important; flex-direction: column-reverse !important; }",
    });
    await expect(
      expectNavigationStacksInOrder(page, "default"),
    ).rejects.toThrow(/Navigation: item 3 is not below item 2/);
  });
});
