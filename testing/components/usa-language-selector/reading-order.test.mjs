import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  example,
  expectListOpen,
  linkNames,
  linksFor,
  mobileViewport,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/** Every rendered box of `locator`'s elements, in document order. */
async function boxesOf(locator) {
  const boxes = [];
  for (const element of await locator.all()) {
    const box = await element.boundingBox();
    expect(box, "Rendered box of each link").not.toBeNull();
    boxes.push(box);
  }
  return boxes;
}

/**
 * Scenario: open the list with a click, then compare document order with
 * the rendered position of the button and each link, and read the
 * accessibility tree of the example.
 * Expected: the list is shown below its button with each link below the one
 * before it, and the tree reads the button, then every link in that order.
 */
async function expectOpenListReadsInOrder(page) {
  const button = toggle(page);
  await button.click();
  await expectListOpen(button, true);
  await fontsSettled(page);
  const links = await linksFor(button);
  expect(await links.count(), "Links in the open list").toBe(linkNames.length);
  expectFlowOrder([await button.boundingBox(), ...(await boxesOf(links))], {
    description: "Language selector",
    stacked: true,
  });
  await expectAriaOrder(example(page), [
    'button "Languages"',
    ...linkNames.map((name) => `link "${name}"`),
  ]);
}

/**
 * Scenario: read the accessibility tree of the example with the list closed.
 * Expected: the tree holds one Languages button, the one shown, and none of
 * the links.
 */
async function expectClosedListUnread(page) {
  const tree = await example(page).ariaSnapshot();
  expect(
    tree.split('button "Languages"').length - 1,
    `Languages buttons in the tree\nTree: ${tree}`,
  ).toBe(1);
  for (const name of linkNames)
    expect(tree, `Closed list link ${name} in the tree`).not.toContain(
      `link "${name}"`,
    );
}

describe("three-or-more variant", () => {
  test("[LN-O01] The button and links read in the order they are shown", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectOpenListReadsInOrder(page);
  });

  test("[LN-O02] The closed list stays out of the reading order", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectClosedListUnread(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-O01] The button and links read in the order they are shown", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectOpenListReadsInOrder(page);
  });

  test("[LN-O02] The closed list stays out of the reading order", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectClosedListUnread(page);
  });
});

describe("in-header variant", () => {
  test("[LN-O01] The button and links read in the order they are shown", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectOpenListReadsInOrder(page);
  });

  test("[LN-O01-mobile] The mobile button and links read in the order they are shown", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectOpenListReadsInOrder(page);
  });

  test("[LN-O02] The closed list and the hidden copy stay out of the reading order", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectClosedListUnread(page);
  });

  test("[LN-O02-mobile] The closed mobile list and the hidden copy stay out of the reading order", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectClosedListUnread(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more list is drawn above its button instead of
   * below it.
   * Expected: the order check rejects the first link shown before the button.
   */
  test(
    "[LN-O01] A list shown above its button fails the reading order check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content:
          ".usa-language__submenu { top: auto !important; bottom: 100% !important; }",
      });
      await expect(expectOpenListReadsInOrder(page)).rejects.toThrow(
        /Language selector: item 2 is not below item 1/,
      );
    },
  );

  /**
   * Scenario: the closed three-or-more list loses its hidden attribute but
   * is moved off screen, where assistive technology still reads it.
   * Expected: the closed list check rejects the first link in the tree.
   */
  test(
    "[LN-O02] A closed list left in the tree fails the reading order check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.locator("#language-options").evaluate((list) => {
        list.hidden = false;
        list.style.cssText =
          "display: block; position: absolute; left: -9999px";
      });
      await expect(expectClosedListUnread(page)).rejects.toThrow(
        /Closed list link العربية \(Arabic\) in the tree/,
      );
    },
  );
});
