import { expect } from "vitest";
import { expectFocusPaintedOnFocused } from "#support/color.mjs";
import { focusedDescription } from "#support/focus.mjs";
import { expectForcedEdgeAndTextContrast } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  expectControlsFit,
  expectInsideViewport,
  expectLabelsFit,
  narrowViewport,
} from "#support/layout.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";

export const cards = ".usa-card";
export const links = ".usa-card a";
/** The template's only link text: every card's footer link reads it. */
export const linkLabel = "Visit Florida Keys";
/** The template's default alt text, which every story image keeps. */
export const imageAlt = "A placeholder image";

/**
 * The cards of each story in document order: the title, whether the card has
 * an image, whether usa-card--header-first shows the heading above it, and
 * whether usa-card--flag sets the image beside the text from the tablet
 * breakpoint, on the right with flag_direction "right". The test pattern
 * repeats two titles, and its fifth and sixth cards ask for the right side
 * without the flag class, which the template then ignores.
 */
export const layouts = {
  default: [
    { title: "Card" },
    { title: "Card with Media", media: true },
    { title: "Media with header first", media: true, headerFirst: true },
    { title: "Inset media", media: true },
    { title: "Exdent media", media: true },
  ],
  flag: [
    { title: "Default flag", media: true, flag: "left" },
    { title: "Flag media right inset", media: true, flag: "right" },
  ],
  media: [
    { title: "Default media", media: true },
    { title: "Inset media", media: true },
    { title: "Exdent media", media: true },
    { title: "Media with header first", media: true, headerFirst: true },
  ],
  test: [
    { title: "He had a little small bull pup", media: true, headerFirst: true },
    { title: "There was a feller here once by the name of Jim Smiley" },
    {
      title: "I hereunto append the result",
      media: true,
      headerFirst: true,
      flag: "left",
    },
    { title: "My friend's friend", media: true, flag: "right" },
    {
      title: "If that was the design, it certainly succeeded",
      media: true,
      headerFirst: true,
    },
    { title: "Garrulous old Simon Wheeler", media: true },
    { title: "He never smiled, he never frowned", media: true },
    { title: "Garrulous old Simon Wheeler", media: true },
    {
      title: "He never smiled, he never frowned",
      media: true,
      headerFirst: true,
    },
  ],
};

/**
 * The cards on each visual row at 1280px, from the grid column classes:
 * tablet:grid-col-4 puts three in a row, desktop:grid-col-6 and
 * tablet:grid-col-6 two, and the test pattern's grid-col-fill card shares a
 * row with two others.
 */
export const desktopRows = {
  default: [3, 2],
  flag: [2],
  media: [3, 1],
  test: [2, 2, 3, 2],
};

/**
 * The position of the card whose link has focus, or -1 when focus is
 * elsewhere.
 */
export const focusedCardIndex = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".usa-card")].indexOf(
      document.activeElement.closest(".usa-card"),
    ),
  );

/**
 * Focuses the sentinel before the cards, then presses Tab once per card in
 * `variant`, expecting each press to land on the link inside the next card.
 * `visit(index, before)` runs on each link, where `before` is an
 * unfocusedShot taken before that press when `unfocusedShots` is on. Tab
 * scrolls a link that already partly shows at the fold at most until its box
 * shows, which leaves the ring around the box past the viewport edge, and
 * scrolling under a baseline shot would shift the page. So with `centered`,
 * which `unfocusedShots` turns on, the next link is scrolled to the middle of
 * the viewport before each press, for checks that read the pixels around its
 * ring. With `belowFold`, the next link is instead scrolled one link height
 * below the viewport before each press, so the browser must scroll every
 * focused link into view whatever part of it the layout leaves at the fold.
 */
export async function walkCards(
  page,
  variant,
  visit = async () => {},
  { unfocusedShots = false, centered = unfocusedShots, belowFold = false } = {},
) {
  await page.locator("#before-card").focus();
  for (const [index, { title }] of layouts[variant].entries()) {
    const next = page.locator(links).nth(index);
    if (centered)
      await next.evaluate((link) => link.scrollIntoView({ block: "center" }));
    if (belowFold)
      await next.evaluate((link) => {
        const { top, height } = link.getBoundingClientRect();
        window.scrollBy({
          top: top - window.innerHeight - height,
          behavior: "instant",
        });
      });
    const before = unfocusedShots ? await unfocusedShot(page) : undefined;
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement.matches(".usa-card a")),
      `Tab ${index + 1} must reach a card link, not ${await focusedDescription(page)}`,
    ).toBe(true);
    expect(
      await focusedCardIndex(page),
      `Tab ${index + 1} must reach the link in card ${index + 1}, "${title}"`,
    ).toBe(index);
    await visit(index, before);
  }
}

/** The widths the cards are measured at: rows at 1280px, stacked at 320px. */
export const viewports = [desktopContext.viewport, narrowViewport];

/**
 * Read top to bottom, the cards of `variant` show one to a visual row, in
 * the order they are read, as the grid stacks them below the tablet
 * breakpoint.
 */
export const expectCardsInOneColumn = (page, variant) =>
  expectReadingOrder(page.locator(cards), {
    count: layouts[variant].length,
    lines: layouts[variant].map(() => 1),
  });

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the cards through every card link, comparing screenshots
 * before and after each Tab.
 * Expected: every card link paints its focus ring color on all four sides.
 */
export async function expectFocusPaintedOnEveryCard(
  page,
  variant,
  sizes = viewports,
) {
  for (const viewport of sizes) {
    await page.setViewportSize(viewport);
    await walkCards(
      page,
      variant,
      (index, before) => expectFocusPaintedOnFocused(page, before),
      { unfocusedShots: true },
    );
  }
}

/**
 * Scenario: with forced colors emulated or an installed contrast palette,
 * sample every card link's edge and label, then at 1280px and 320px Tab
 * through every card link comparing screenshots before and after each Tab.
 * Expected: forced colors apply, each link's edge is at least 3:1 against the
 * page and its label at least 4.5:1 against its fill, and every link paints
 * its focus ring color on all four sides.
 */
export async function expectForcedColorsKeepLinks(page, variant) {
  await expectForcedEdgeAndTextContrast(page, {
    selector:
      '.usa-button:not(:disabled):not([aria-disabled="true"]):not(.usa-button--unstyled)',
    neighbors: ".usa-button",
  });
  await expectFocusPaintedOnEveryCard(page, variant);
}

/**
 * Problems with each card's image: an image that is not shown, that extends
 * outside its card, or that covers the card's heading, text or link, as a
 * flag image beside text that is too narrow would.
 */
const mediaProblems = (page) =>
  page.locator(cards).evaluateAll((elements) => {
    const problems = [];
    for (const [index, card] of elements.entries()) {
      const media = card.querySelector(".usa-card__media");
      if (!media) continue;
      const container = card
        .querySelector(".usa-card__container")
        .getBoundingClientRect();
      const image = card.querySelector(".usa-card__img img");
      const shown = image.getBoundingClientRect();
      if (shown.width < 1 || shown.height < 1)
        problems.push(`Card ${index + 1} image is not shown`);
      if (
        shown.left < container.left - 1 ||
        shown.right > container.right + 1 ||
        shown.top < container.top - 1 ||
        shown.bottom > container.bottom + 1
      )
        problems.push(`Card ${index + 1} image extends outside its card`);
      const box = media.getBoundingClientRect();
      for (const part of card.querySelectorAll(
        ".usa-card__header, .usa-card__body, .usa-card__footer",
      )) {
        const area = part.getBoundingClientRect();
        if (
          Math.min(area.right, box.right) - Math.max(area.left, box.left) > 1 &&
          Math.min(area.bottom, box.bottom) - Math.max(area.top, box.top) > 1
        )
          problems.push(
            `Card ${index + 1} ${part.className.match(/usa-card__(\w+)/)[1]} overlaps its image`,
          );
      }
    }
    return problems;
  });

/**
 * Every card lies inside the viewport, its text is painted inside the card,
 * unclipped, and no card overlaps another; each card image is shown inside
 * its card without covering the card's heading, text or link; each link fits
 * its label inside the viewport; and the page needs no horizontal scrolling.
 */
export async function expectCardsFit(page, variant) {
  const count = layouts[variant].length;
  await expectInsideViewport(page, { selector: ".usa-card__container", count });
  await expectLabelsFit(page, {
    selector: ".usa-card__container",
    noun: "Card",
    count,
  });
  const problems = await mediaProblems(page);
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
  await expectControlsFit(page, {
    selector: ".usa-button",
    unboxed: ".usa-button--unstyled",
    noun: "Button",
  });
}
