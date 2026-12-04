import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import {
  cards,
  desktopRows,
  expectCardsInOneColumn,
  imageAlt,
  layouts,
  linkLabel,
} from "#components/usa-card/cards.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectAriaOrder,
  expectFlowOrder,
  expectReadingOrder,
} from "#support/reading-order.mjs";

// Sub-pixel rounding allowed where an image meets the text beside it.
const edgeTolerance = 1;

/**
 * Scenario: read the accessibility tree of each card in turn.
 * Expected: the card's heading comes first, then its image when it has one,
 * then the first words of its text, then its link, so a screen reader user
 * meets the title before what it introduces.
 */
async function expectCardsReadInOrder(page, variant) {
  for (const [index, { title, media }] of layouts[variant].entries()) {
    const card = page.locator(cards).nth(index);
    const opening = (await card.locator(".usa-card__body").innerText())
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .join(" ");
    await expectAriaOrder(card, [
      `heading "${title}"`,
      ...(media ? [`img "${imageAlt}"`] : []),
      opening,
      `link "${linkLabel}"`,
    ]);
  }
}

/** The four parts of each card as boxes, null where a card has no image. */
const cardParts = (page) =>
  page.locator(cards).evaluateAll((elements) =>
    elements.map((card) =>
      Object.fromEntries(
        ["header", "media", "body", "footer"].map((part) => {
          const element = card.querySelector(`.usa-card__${part}`);
          if (!element) return [part, null];
          const { x, y, width, height } = element.getBoundingClientRect();
          return [part, { x, y, width, height }];
        }),
      ),
    ),
  );

/**
 * Scenario: measure each card's heading, image, text and link boxes.
 * Expected: the heading, text and link stack top to bottom in the order they
 * are read. The image is the one part the card styles may show out of that
 * order: .usa-card__media has `order: first`, so it shows above the heading
 * it follows in the source; usa-card--header-first keeps it between the
 * heading and the text; and from the tablet breakpoint usa-card--flag sets it
 * beside the text, left or, with usa-card--media-right, right. Every card
 * must take the place its classes give it, which proves the layout applied.
 */
async function expectCardSequence(page, variant, { flagApplies }) {
  const problems = [];
  for (const [index, parts] of (await cardParts(page)).entries()) {
    const { headerFirst, flag } = layouts[variant][index];
    const label = `Card ${index + 1}`;
    expectFlowOrder([parts.header, parts.body, parts.footer], {
      description: label,
      stacked: true,
    });
    const { media, header, body } = parts;
    if (!media) continue;
    if (flagApplies && flag === "left") {
      if (media.x + media.width > header.x + edgeTolerance)
        problems.push(`${label} image is not left of its heading`);
    } else if (flagApplies && flag === "right") {
      if (media.x < header.x + header.width - edgeTolerance)
        problems.push(`${label} image is not right of its heading`);
    } else if (headerFirst) {
      if (media.y < header.y + header.height - edgeTolerance)
        problems.push(`${label} image is not below its heading`);
      if (body.y < media.y + media.height - edgeTolerance)
        problems.push(`${label} text is not below its image`);
    } else if (media.y + media.height > header.y + edgeTolerance)
      problems.push(`${label} image is not above its heading`);
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/**
 * Scenario: the cards at 1280px, where the grid classes set them in rows,
 * and at 320px, where each card takes the full width.
 * Expected: read top to bottom and left to right, the visual rows list the
 * cards in DOM order, with the number of cards on each row the grid classes
 * give.
 */
async function expectCardsShownInOrder(page, variant) {
  await expectReadingOrder(page.locator(cards), {
    count: layouts[variant].length,
    lines: desktopRows[variant],
  });
  await page.setViewportSize(narrowViewport);
  await expectCardsInOneColumn(page, variant);
}

describe("default variant", () => {
  test("[CD-O01] Each card reads its heading, image, text and link in that order", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardsReadInOrder(page, "default");
  });

  test("[CD-O02] Cards are shown in reading order in rows at 1280px and stacked at 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardsShownInOrder(page, "default");
  });

  test("[CD-O03] Each card stacks its heading, text and link in reading order at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardSequence(page, "default", { flagApplies: true });
    await page.setViewportSize(narrowViewport);
    await expectCardSequence(page, "default", { flagApplies: false });
  });
});

describe("flag variant", () => {
  test("[CD-O01] Each card reads its heading, image, text and link in that order", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardsReadInOrder(page, "flag");
  });

  test("[CD-O02] Cards are shown in reading order in rows at 1280px and stacked at 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardsShownInOrder(page, "flag");
  });

  test("[CD-O03] Each card stacks its heading, text and link in reading order at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardSequence(page, "flag", { flagApplies: true });
    await page.setViewportSize(narrowViewport);
    await expectCardSequence(page, "flag", { flagApplies: false });
  });
});

describe("media variant", () => {
  test("[CD-O01] Each card reads its heading, image, text and link in that order", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardsReadInOrder(page, "media");
  });

  test("[CD-O02] Cards are shown in reading order in rows at 1280px and stacked at 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardsShownInOrder(page, "media");
  });

  test("[CD-O03] Each card stacks its heading, text and link in reading order at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardSequence(page, "media", { flagApplies: true });
    await page.setViewportSize(narrowViewport);
    await expectCardSequence(page, "media", { flagApplies: false });
  });
});

describe("test variant", () => {
  test("[CD-O01] Each card reads its heading, image, text and link in that order", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardsReadInOrder(page, "test");
  });

  test("[CD-O02] Cards are shown in reading order in rows at 1280px and stacked at 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardsShownInOrder(page, "test");
  });

  test("[CD-O03] Each card stacks its heading, text and link in reading order at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardSequence(page, "test", { flagApplies: true });
    await page.setViewportSize(narrowViewport);
    await expectCardSequence(page, "test", { flagApplies: false });
  });
});

/**
 * Negative controls move one card part and prove the named check rejects
 * it.
 * Scenario: a story with one part moved, as each control describes.
 * Expected: the named check rejects the moved part.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: move the second card's image after its link in the source,
   * then run the card reading order check.
   * Expected: the check rejects the card text, which the image now follows.
   */
  test("[CD-O01] An image read after its card's link fails the card reading order check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.evaluate(() => {
      const card = document.querySelectorAll(".usa-card")[1];
      card
        .querySelector(".usa-card__footer")
        .after(card.querySelector(".usa-card__media"));
    });
    await expect(expectCardsReadInOrder(page, "default")).rejects.toThrow(
      "Lorem ipsum dolor must follow the part before it",
    );
  });

  /**
   * Scenario: give the third card `order: -1` so it shows first in the
   * group at 1280px, then run the card order check.
   * Expected: the check rejects the card shown before the two it follows.
   */
  test("[CD-O02] A card shown first out of source order fails the card order check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(cards)
      .nth(2)
      .evaluate((card) => {
        card.style.order = "-1";
      });
    await expect(
      expectReadingOrder(page.locator(cards), {
        count: 5,
        lines: desktopRows.default,
      }),
    ).rejects.toThrow("Blocks must be shown in the order they are read");
  });

  /**
   * Scenario: give the first card's footer `order: -2` so its link shows
   * above its heading, then run the card part order check.
   * Expected: the check rejects the link shown above the text it follows.
   */
  test("[CD-O03] A link shown above its card's heading fails the card part order check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content:
        ".usa-card:first-child .usa-card__footer { order: -2 !important; }",
    });
    await expect(
      expectCardSequence(page, "default", { flagApplies: true }),
    ).rejects.toThrow("Card 1: item 3 is not below item 2");
  });

  /**
   * Scenario: remove usa-card--flag from the first flag card, so its image
   * shows above its heading at 1280px, then run the card part order check.
   * Expected: the check rejects the image not shown beside the text.
   */
  test("[CD-O03] A flag card without the flag class fails the card part order check", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await page
      .locator(cards)
      .first()
      .evaluate((card) => card.classList.remove("usa-card--flag"));
    await expect(
      expectCardSequence(page, "flag", { flagApplies: true }),
    ).rejects.toThrow("Card 1 image is not left of its heading");
  });
});
