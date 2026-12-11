import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import {
  expectEachTextContrast,
  expectFocusRingContrastOnFocused,
  expectTextContrast,
  expectVisitedTextContrast,
} from "#support/color.mjs";
import {
  expectFocusPaintedOnEveryCard,
  layouts,
  links,
  viewports,
  walkCards,
} from "#components/usa-card/cards.mjs";

/**
 * The test pattern's first and sixth cards, whose container_overrides fill
 * them with bg-base-lightest gray. The others keep the white card fill.
 */
const grayTestCards = [0, 5];
const isGrayTestCard = (index) => grayTestCards.includes(index);

/**
 * Scenario: at 1280px and at 320px, Tab through every card link, sampling
 * the pixels just inside and just outside the focus ring of each link that
 * `measured` accepts.
 * Expected: each ring contrasts at least 3:1 with both.
 */
async function expectFocusRingContrastOnEveryCard(
  page,
  variant,
  measured = () => true,
) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await walkCards(
      page,
      variant,
      async (index) => {
        if (measured(index)) await expectFocusRingContrastOnFocused(page);
      },
      { centered: true },
    );
  }
}

/**
 * Scenario: every card heading, every paragraph and list item in the card
 * bodies and every card link idle, then each link hovered in turn.
 * Expected: each shows text at least 4.5:1 against its background, or 3:1
 * for large text, in every state.
 */
async function expectCardTextContrast(page, variant) {
  const count = layouts[variant].length;
  await expectEachTextContrast(page.locator(".usa-card__heading"), {
    state: "idle",
    largeText: true,
    minimumCount: count,
  });
  await expectEachTextContrast(
    page.locator(".usa-card__body :is(p, li):not(:empty)"),
    { state: "idle", largeText: true, minimumCount: count },
  );
  const all = await page.locator(links).all();
  expect(all.length, "Card links").toBe(count);
  for (const link of all) await expectTextContrast(link, { state: "idle" });
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: with every card link pointed at the test page itself and shown
 * visited, read each link's painted text idle, then hovered.
 * Expected: each paints the color its :visited rules declare, at least 4.5:1
 * against the link's fill.
 */
async function expectVisitedLinkContrast(page, variant) {
  await expectVisitedTextContrast(page, page.locator(links), {
    minimumCount: layouts[variant].length,
  });
}

describe("default variant", () => {
  test("[CD-V01] Keyboard focus paints a ring on every card link at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectFocusPaintedOnEveryCard(page, "default");
  });

  test("[CD-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectFocusRingContrastOnEveryCard(page, "default");
  });

  test("[CD-V03] Card text has at least 4.5:1 contrast and link text idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectCardTextContrast(page, "default");
  });

  test("[CD-V03-visited] Visited card link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectVisitedLinkContrast(page, "default");
  });
});

describe("flag variant", () => {
  test("[CD-V01] Keyboard focus paints a ring on every card link at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectFocusPaintedOnEveryCard(page, "flag");
  });

  test("[CD-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectFocusRingContrastOnEveryCard(page, "flag");
  });

  test("[CD-V03] Card text has at least 4.5:1 contrast and link text idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectCardTextContrast(page, "flag");
  });

  test("[CD-V03-visited] Visited card link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectVisitedLinkContrast(page, "flag");
  });
});

describe("media variant", () => {
  test("[CD-V01] Keyboard focus paints a ring on every card link at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectFocusPaintedOnEveryCard(page, "media");
  });

  test("[CD-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectFocusRingContrastOnEveryCard(page, "media");
  });

  test("[CD-V03] Card text has at least 4.5:1 contrast and link text idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectCardTextContrast(page, "media");
  });

  test("[CD-V03-visited] Visited card link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectVisitedLinkContrast(page, "media");
  });
});

describe("test variant", () => {
  test("[CD-V01] Keyboard focus paints a ring on every card link at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectFocusPaintedOnEveryCard(page, "test");
  });

  test("[CD-V02] Focus rings in the white cards have at least 3:1 contrast with their surroundings", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectFocusRingContrastOnEveryCard(
      page,
      "test",
      (index) => !isGrayTestCard(index),
    );
  });

  /**
   * Scenario: at 1280px and at 320px, focus the link in each gray card and
   * sample the pixels just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the gray card fill on
   * both sides, so the focused link stands out in a gray card as it does in
   * a white one.
   */
  test(
    "[CD-V02] Focus rings in the gray cards have at least 3:1 contrast with their surroundings",
    { tags: ["CD-GRAY-CARD-FOCUS-CONTRAST"] },
    async ({ page, openCard }) => {
      await openCard("test");
      await expectFocusRingContrastOnEveryCard(page, "test", isGrayTestCard);
    },
  );

  test("[CD-V03] Card text has at least 4.5:1 contrast and link text idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectCardTextContrast(page, "test");
  });

  test("[CD-V03-visited] Visited card link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await expectVisitedLinkContrast(page, "test");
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
   * Scenario: remove the focus ring from the third card's link, then run the
   * focus paint check.
   * Expected: the check rejects the third link's missing ring.
   */
  test("[CD-V01] A card link without a focus ring fails the focus paint check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content: ".usa-card:nth-child(3) a:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryCard(page, "default"),
    ).rejects.toThrow(/Outline style on a "Visit Florida Keys"/);
  });

  /**
   * Scenario: make the second card link's focus ring transparent, then run
   * the focus paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[CD-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await page.addStyleTag({
      content:
        ".usa-card:nth-child(2) a:focus { outline-color: transparent !important; }",
    });
    await expect(expectFocusPaintedOnEveryCard(page, "flag")).rejects.toThrow(
      /Keyboard focus must paint visible pixels/,
    );
  });

  /**
   * Scenario: clip each card container to its own box with overflow hidden
   * and no footer padding, so the ring outside the link is cut off at the
   * card edge, then run the focus paint check.
   * Expected: the check rejects the clipped edge of the focus ring.
   */
  test("[CD-V01] A card clipping its link's focus ring fails the focus paint check", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await page.addStyleTag({
      content:
        ".usa-card__container { overflow: hidden !important; } .usa-card__footer { padding: 0 !important; } .usa-card a { margin: 0 !important; }",
    });
    await expect(expectFocusPaintedOnEveryCard(page, "media")).rejects.toThrow(
      /edge of the focus ring/,
    );
  });

  /**
   * Scenario: color the card links' focus ring pale blue on the white cards,
   * then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[CD-V02] A pale focus ring fails the ring contrast check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content:
        ".usa-card a:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryCard(page, "default"),
    ).rejects.toThrow(/Focus ring contrast with the color/);
  });

  /**
   * Scenario: color the body text of the second card light gray, then run
   * the text contrast check.
   * Expected: the check rejects the body text below 4.5:1.
   */
  test("[CD-V03] Pale card body text fails the text contrast check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content:
        ".usa-card:nth-child(2) .usa-card__body { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectCardTextContrast(page, "default")).rejects.toThrow(
      /must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: lighten the last card link's fill on hover until its white
   * text fades, then run the text contrast check.
   * Expected: the check rejects the hovered link text.
   */
  test("[CD-V03] A pale hovered card link fails the text contrast check", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await page.addStyleTag({
      content:
        ".usa-card:last-child a:hover { background-color: rgb(115, 179, 231) !important; }",
    });
    await expect(expectCardTextContrast(page, "flag")).rejects.toThrow(
      /\(hovered\) must contrast at least 4\.5:1/,
    );
  });

  /**
   * Scenario: color visited card links light blue on their blue fill, then
   * run the visited text contrast check.
   * Expected: the check rejects the first link, visited, below 4.5:1.
   */
  test("[CD-V03-visited] A pale visited card link fails the visited text contrast check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content: ".usa-card a:visited { color: rgb(115, 179, 231) !important; }",
    });
    await expect(expectVisitedLinkContrast(page, "default")).rejects.toThrow(
      /"Visit Florida Keys" \(visited\) must contrast at least 4\.5:1 with its background/,
    );
  });
});

/**
 * Positive controls change one detail and prove the named check accepts it.
 * Scenario: the test pattern with one detail changed, as the control
 * describes.
 * Expected: the named check accepts the changed detail.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: color the focus ring of the gray cards' links with the
   * theme's primary darker blue, rgb(26, 68, 128), then run the ring
   * contrast check on those links.
   * Expected: the check accepts both rings, so the gray card failure comes
   * from the ring's color against the fill, not from how it is measured.
   */
  test("[CD-V02] A dark blue focus ring in the gray cards passes the ring contrast check", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
    await page.addStyleTag({
      content:
        ".usa-card a:focus { outline-color: rgb(26, 68, 128) !important; }",
    });
    await expectFocusRingContrastOnEveryCard(page, "test", isGrayTestCard);
  });
});
