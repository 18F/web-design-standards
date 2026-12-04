import { expect } from "vitest";
import { expectBlockTextFits, expectInsideViewport } from "#support/layout.mjs";
import {
  sectionButtons,
  socialLinks,
  textBlocks,
} from "#components/usa-footer/footer.mjs";

// The text blocks each story shows from the 480px breakpoint up. Below it the
// big footer shows 12 with every section closed: its 16 links are hidden.
export const textBlockCounts = { default: 9, big: 28, slim: 8 };
const closedBigTextBlocks = 12;
const linksPerSection = 4;

/**
 * Every shown text block in the footer is painted, unclipped, inside the
 * viewport and clear of other text, any social links stay inside the
 * viewport, and the page does not scroll horizontally. `count` is the number
 * of text blocks shown.
 */
export async function expectFooterFits(page, count) {
  await expectBlockTextFits(page, {
    selector: textBlocks,
    count,
    subject: "Footer page",
  });
  if (await page.locator(socialLinks).count())
    await expectInsideViewport(page, { selector: socialLinks, count: 5 });
}

/**
 * Below the 480px breakpoint the big footer fits with every section closed,
 * then with each section opened in turn by `press`, a click unless given.
 */
export async function expectMobileBigFooterFits(
  page,
  { press = (button) => button.click() } = {},
) {
  await expectFooterFits(page, closedBigTextBlocks);
  const buttons = await sectionButtons(page).all();
  expect(buttons.length, "Section buttons").toBe(4);
  for (const button of buttons) {
    await press(button);
    await expectFooterFits(page, closedBigTextBlocks + linksPerSection);
  }
}
