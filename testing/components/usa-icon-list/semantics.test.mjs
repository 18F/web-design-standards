import { describe } from "vitest";
import { test, expect } from "#components/usa-icon-list/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";

/**
 * Playwright computes these roles from the DOM and ARIA in every browser. It
 * does not apply WebKit's platform rule that can drop the list role when
 * list-style is none; only VoiceOver in the screen reader job observes that.
 * Paragraph text is copy, checked by the reviewed copy tests, so it is cut
 * to an ellipsis here.
 */
async function treeOf(page) {
  return (await page.locator(".usa-icon-list").ariaSnapshot()).replace(
    /^(\s*- paragraph:) \S.*$/gm,
    "$1 …",
  );
}

const textItems = (texts) =>
  ["- list:", ...texts.map((text) => `  - listitem: ${text}`)].join("\n");

const titledItems = (titles) =>
  [
    "- list:",
    ...titles.flatMap((title) => [
      "  - listitem:",
      `    - heading "${title}" [level=3]`,
      "    - paragraph: …",
    ]),
  ].join("\n");

/**
 * Every icon is an SVG hidden with aria-hidden="true", so its container adds
 * nothing to the accessibility tree, and each item exposes exactly the text
 * it shows. There are `count` items.
 */
async function expectIconsHidden(page, count) {
  const items = page.locator(".usa-icon-list__item");
  expect(await items.count(), "Item count").toBe(count);
  for (const [index, item] of (await items.all()).entries()) {
    const label = `Item ${index + 1}`;
    expect(
      await item.locator(".usa-icon-list__icon").ariaSnapshot(),
      `${label} icon in the accessibility tree`,
    ).toBe("");
    expect(
      await item
        .locator(".usa-icon-list__icon svg")
        .getAttribute("aria-hidden"),
      `${label} icon aria-hidden`,
    ).toBe("true");
    const shown = normalizeSpace(
      await item.locator(".usa-icon-list__content").innerText(),
    );
    const exposed = normalizeSpace(
      (await item.ariaSnapshot())
        .split("\n")
        .map((line) =>
          line
            .replace(/^\s*- (?:listitem|paragraph|text):?\s*/, "")
            .replace(/^\s*- heading "(.*)" \[level=\d\]$/, "$1"),
        )
        .join(" "),
    );
    expect(exposed, `${label} exposed text`).toBe(shown);
  }
}

describe("default variant", () => {
  /** Expected: the icon list is a list of exactly three text items. */
  test("[IL-S01] The icon list exposes a list of three items that hold only their text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    expect(await treeOf(page)).toBe(
      textItems([
        "Wash your hands for 20 seconds with soap",
        "Stay six feet away from others",
        "Avoid large gatherings",
      ]),
    );
  });

  test("[IL-S02] Every icon is hidden and each item exposes only its text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("default");
    await expectIconsHidden(page, 3);
  });

  /**
   * Scenario: aria-hidden is removed from the first icon, so its role="img"
   * SVG is exposed with no name.
   * Expected: the icon hiding check rejects the exposed image.
   */
  test(
    "[IL-S02] An icon exposed as an image fails the icon hiding check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__icon svg")
        .first()
        .evaluate((svg) => svg.removeAttribute("aria-hidden"));
      await expect(expectIconsHidden(page, 3)).rejects.toThrow(
        "Item 1 icon in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the first item's text is hidden with aria-hidden="true", so
   * only its hidden icon is left to carry its meaning.
   * Expected: the icon hiding check rejects the item exposing none of the
   * text it shows.
   */
  test(
    "[IL-S02] An item whose text is hidden from screen readers fails the icon hiding check",
    { tags: ["control"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await page
        .locator(".usa-icon-list__content")
        .first()
        .evaluate((content) => content.setAttribute("aria-hidden", "true"));
      await expect(expectIconsHidden(page, 3)).rejects.toThrow(
        "Item 1 exposed text",
      );
    },
  );
});

describe("custom-rich variant", () => {
  /**
   * Expected: the icon list is a list of three items, each holding a level 3
   * heading and a paragraph.
   */
  test("[IL-S01] The icon list exposes a list of three items, each with a title heading and a paragraph", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-rich");
    expect(await treeOf(page)).toBe(
      titledItems([
        "Let the sun shine.",
        "Adjust your schedule.",
        "Fill it up.",
      ]),
    );
  });

  test("[IL-S02] Every icon is hidden and each item exposes only its text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-rich");
    await expectIconsHidden(page, 3);
  });
});

describe("custom-size variant", () => {
  /**
   * Expected: the icon list is a list of three text items, each led by its
   * bold word.
   */
  test("[IL-S01] The icon list exposes a list of three items that hold only their text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-size");
    expect(await treeOf(page)).toBe(
      textItems([
        "Timing. Is now the right time to start a business?",
        "Funding. Do I have enough money to launch a business?",
        "Need. Will this business fill a real need for my customers?",
      ]),
    );
  });

  test("[IL-S02] Every icon is hidden and each item exposes only its text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("custom-size");
    await expectIconsHidden(page, 3);
  });
});

describe("rich variant", () => {
  test("[IL-S01] The icon list exposes a list of three items, each with a title heading and a paragraph", async ({
    page,
    openIconList,
  }) => {
    await openIconList("rich");
    expect(await treeOf(page)).toBe(
      titledItems([
        "Donate cash when possible.",
        "Confirm what donations are needed.",
        "Talk to trusted organizations about volunteering.",
      ]),
    );
  });

  test("[IL-S02] Every icon is hidden and each item exposes only its text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("rich");
    await expectIconsHidden(page, 3);
  });
});

describe("simple variant", () => {
  test("[IL-S01] The icon list exposes a list of four items that hold only their text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("simple");
    expect(await treeOf(page)).toBe(
      textItems([
        "No processing lines",
        "Access to expedited entry benefits in other countries",
        "Available at major U.S. airports",
        "Reduced wait times",
      ]),
    );
  });

  test("[IL-S02] Every icon is hidden and each item exposes only its text", async ({
    page,
    openIconList,
  }) => {
    await openIconList("simple");
    await expectIconsHidden(page, 4);
  });
});
