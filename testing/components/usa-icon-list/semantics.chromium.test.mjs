import { describe } from "vitest";
import { axProperties, axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-icon-list/browser.mjs";

const itemSelector = (index) =>
  `#icon-list-example .usa-icon-list__item:nth-child(${index})`;

/**
 * Screen readers hear an icon list through the accessibility tree: each of
 * the `count` icons is ignored, and each item exposes the text it shows.
 * Chromium joins a title and its paragraph without a space, so whitespace is
 * left out of the comparison.
 */
async function expectTreeIgnoresIcons(page, count) {
  expect(await page.locator(".usa-icon-list__item").count(), "Item count").toBe(
    count,
  );
  for (let index = 1; index <= count; index += 1) {
    const item = itemSelector(index);
    expect(
      (await axProperties(page, `${item} .usa-icon`)).ignored,
      `Item ${index} icon must be ignored by the accessibility tree`,
    ).toBe(true);
    const shown = await page
      .locator(`${item} .usa-icon-list__content`)
      .innerText();
    const exposed = await axText(page, item);
    expect(
      exposed.replace(/\s+/g, ""),
      `Item ${index} text in the accessibility tree, "${exposed}"`,
    ).toBe(shown.replace(/\s+/g, ""));
  }
}

describe("default variant", () => {
  test("[IL-S03] The accessibility tree ignores every icon and exposes each item's text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    await expectTreeIgnoresIcons(page, 3);
  });
});

describe("custom-rich variant", () => {
  test("[IL-S03] The accessibility tree ignores every icon and exposes each item's text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-rich");
    await expectTreeIgnoresIcons(page, 3);
  });
});

describe("custom-size variant", () => {
  test("[IL-S03] The accessibility tree ignores every icon and exposes each item's text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-size");
    await expectTreeIgnoresIcons(page, 3);
  });
});

describe("rich variant", () => {
  test("[IL-S03] The accessibility tree ignores every icon and exposes each item's text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("rich");
    await expectTreeIgnoresIcons(page, 3);
  });
});

describe("simple variant", () => {
  test("[IL-S03] The accessibility tree ignores every icon and exposes each item's text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("simple");
    await expectTreeIgnoresIcons(page, 4);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: aria-hidden is removed from the first icon of the default
   * story, so Chromium exposes its role="img" SVG.
   * Expected: the accessibility tree check rejects the first icon.
   */
  test(
    "[IL-S03] An exposed icon fails the accessibility tree check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__icon svg")
        .first()
        .evaluate((svg) => svg.removeAttribute("aria-hidden"));
      await expect(expectTreeIgnoresIcons(page, 3)).rejects.toThrow(
        "Item 1 icon must be ignored by the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the second item's text of the default story is hidden with
   * aria-hidden="true".
   * Expected: the accessibility tree check rejects the second item's empty
   * text.
   */
  test(
    "[IL-S03] An item whose text is hidden fails the accessibility tree check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__content")
        .nth(1)
        .evaluate((content) => content.setAttribute("aria-hidden", "true"));
      await expect(expectTreeIgnoresIcons(page, 3)).rejects.toThrow(
        "Item 2 text in the accessibility tree",
      );
    },
  );
});
