import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import { snapshotHeadings } from "#support/accessibility-tree.mjs";
import { imageAlt, layouts, linkLabel } from "#components/usa-card/cards.mjs";

/**
 * Playwright computes these roles from the DOM and ARIA in every browser. It
 * does not apply WebKit's platform rule that can drop the list role when
 * list-style is none; only VoiceOver in the screen reader job observes that.
 */
const snapshot = (page) => page.locator("#card-example").ariaSnapshot();
const treeLines = async (page) => (await snapshot(page)).split("\n");

/**
 * Scenario: read the accessibility tree of the example and keep the list,
 * its items and the heading, image and link directly inside each item.
 * Expected: one list holds one item per card, and each item holds that
 * card's level 2 heading, its image when it has one, and its link, so the
 * parts a card groups visually are grouped for assistive technology too.
 * Source: https://www.w3.org/WAI/tutorials/page-structure/content/#lists
 */
async function expectCardList(page, variant) {
  const outline = (await treeLines(page)).filter(
    (line) =>
      line === "- list:" ||
      line === "  - listitem:" ||
      /^ {4}- (?:heading|img|link) /.test(line),
  );
  expect(outline, "The card list").toEqual([
    "- list:",
    ...layouts[variant].flatMap(({ title, media }) => [
      "  - listitem:",
      `    - heading "${title}" [level=2]`,
      ...(media ? [`    - img "${imageAlt}"`] : []),
      `    - link "${linkLabel}":`,
    ]),
  ]);
}

/**
 * Scenario: list every heading in the example, below the page's level 1
 * heading.
 * Expected: one level 2 heading per card, in card order, each named by its
 * card's title.
 */
async function expectCardHeadings(page, variant) {
  const headings = snapshotHeadings(await snapshot(page));
  expect(headings, "Card headings").toEqual(
    layouts[variant].map(({ title }) => ({ name: title, level: 2 })),
  );
}

/**
 * Scenario: list every image the example exposes, and every img element.
 * Expected: each card with media exposes one image named by the story's alt
 * text, and no img element is hidden from the tree or left unnamed.
 */
async function expectImageAlternatives(page, variant) {
  const exposed = (await treeLines(page)).filter((line) =>
    /^\s*- img\b/.test(line),
  );
  const count = layouts[variant].filter(({ media }) => media).length;
  expect(exposed, "Exposed card images").toEqual(
    Array(count).fill(`    - img "${imageAlt}"`),
  );
  expect(
    await page.locator("#card-example img").count(),
    "Card img elements",
  ).toBe(count);
}

/**
 * Scenario: list every link the example exposes with its destination.
 * Expected: one link per card, named by its visible text and pointing at a
 * URL, so the browser treats it as a link and assistive technology announces
 * it as one.
 */
async function expectCardLinks(page, variant) {
  const lines = await treeLines(page);
  const links = lines
    .map((line, index) => [line, lines[index + 1]])
    .filter(([line]) => /^\s*- link\b/.test(line))
    .map((pair) => pair.map((line) => line.trim()));
  expect(links, "Card links").toEqual(
    Array(layouts[variant].length).fill([
      `- link "${linkLabel}":`,
      '- /url: "#"',
    ]),
  );
  for (const link of await page.locator(".usa-card a").all())
    expect(
      (await link.innerText()).trim(),
      "Each card link's visible text",
    ).toBe(linkLabel);
}

describe("default variant", () => {
  test("[CD-S01] The card group is a list with one item per card holding its heading, image and link", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardList(page, "default");
  });

  test("[CD-S02] Card headings are level 2 and named by the card titles", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardHeadings(page, "default");
  });

  test("[CD-S03] Each card image has its alt text as its accessible name", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectImageAlternatives(page, "default");
  });

  test("[CD-S04] Each card link has a link role, its visible text as its name and a destination", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardLinks(page, "default");
  });
});

describe("flag variant", () => {
  test("[CD-S01] The card group is a list with one item per card holding its heading, image and link", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardList(page, "flag");
  });

  test("[CD-S02] Card headings are level 2 and named by the card titles", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardHeadings(page, "flag");
  });

  test("[CD-S03] Each card image has its alt text as its accessible name", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectImageAlternatives(page, "flag");
  });

  test("[CD-S04] Each card link has a link role, its visible text as its name and a destination", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardLinks(page, "flag");
  });
});

describe("media variant", () => {
  test("[CD-S01] The card group is a list with one item per card holding its heading, image and link", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardList(page, "media");
  });

  test("[CD-S02] Card headings are level 2 and named by the card titles", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardHeadings(page, "media");
  });

  test("[CD-S03] Each card image has its alt text as its accessible name", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectImageAlternatives(page, "media");
  });

  test("[CD-S04] Each card link has a link role, its visible text as its name and a destination", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardLinks(page, "media");
  });
});

describe("test variant", () => {
  test("[CD-S01] The card group is a list with one item per card holding its heading, image and link", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardList(page, "test");
  });

  test("[CD-S02] Card headings are level 2 and named by the card titles", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardHeadings(page, "test");
  });

  test("[CD-S03] Each card image has its alt text as its accessible name", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectImageAlternatives(page, "test");
  });

  test("[CD-S04] Each card link has a link role, its visible text as its name and a destination", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardLinks(page, "test");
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
   * Scenario: move the third card's link out of its card to after the card
   * group, then run the card list check.
   * Expected: the check rejects the link outside every list item.
   */
  test("[CD-S01] A link outside its card fails the card list check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.evaluate(() =>
      document
        .querySelector(".usa-card-group")
        .after(document.querySelectorAll(".usa-card a")[2]),
    );
    await expect(expectCardList(page, "default")).rejects.toThrow(
      "The card list",
    );
  });

  /**
   * Scenario: replace the second card's list item with a div, then run the
   * card list check.
   * Expected: the check rejects the card that is no longer a list item.
   */
  test("[CD-S01] A card that is not a list item fails the card list check", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await page.evaluate(() => {
      const card = document.querySelectorAll(".usa-card")[1];
      const replacement = document.createElement("div");
      replacement.className = card.className;
      replacement.replaceChildren(...card.childNodes);
      card.replaceWith(replacement);
    });
    await expect(expectCardList(page, "flag")).rejects.toThrow("The card list");
  });

  /**
   * Scenario: replace the fourth card's h2 with an h3 holding the same title,
   * then run the card heading check.
   * Expected: the check rejects the heading level.
   */
  test("[CD-S02] A level 3 card heading fails the card heading check", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await page.evaluate(() => {
      const heading = document.querySelectorAll(".usa-card__heading")[3];
      const replacement = document.createElement("h3");
      replacement.className = heading.className;
      replacement.textContent = heading.textContent;
      heading.replaceWith(replacement);
    });
    await expect(expectCardHeadings(page, "media")).rejects.toThrow(
      "Card headings",
    );
  });

  /**
   * Scenario: give the second card's image an empty alt, which hides it from
   * the tree, then run the image alternative check.
   * Expected: the check rejects the image that is no longer exposed.
   */
  test("[CD-S03] An image with empty alt text fails the image alternative check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(".usa-card img")
      .first()
      .evaluate((image) => image.setAttribute("alt", ""));
    await expect(expectImageAlternatives(page, "default")).rejects.toThrow(
      "Exposed card images",
    );
  });

  /**
   * Scenario: remove the href from the last card's link, then run the card
   * link check.
   * Expected: the check rejects the link that no longer has a link role.
   */
  test("[CD-S04] A link without an href fails the card link check", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await page
      .locator(".usa-card a")
      .last()
      .evaluate((link) => link.removeAttribute("href"));
    await expect(expectCardLinks(page, "test")).rejects.toThrow("Card links");
  });

  /**
   * Scenario: give the first card's link an aria-label that differs from its
   * visible text, then run the card link check.
   * Expected: the check rejects the link named by something other than its
   * visible text.
   */
  test("[CD-S04] A link named differently from its text fails the card link check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(".usa-card a")
      .first()
      .evaluate((link) => link.setAttribute("aria-label", "Learn more"));
    await expect(expectCardLinks(page, "default")).rejects.toThrow(
      "Card links",
    );
  });
});
