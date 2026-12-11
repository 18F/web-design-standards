import { expect } from "vitest";
import {
  expectBeforeBoxClearOfText,
  expectInsideViewport,
  expectLabelsFit,
  expectTextBlocksApart,
  expectTightLabelsFit,
} from "#support/layout.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  alertBody,
  alerts,
  textBlocks,
} from "#components/usa-site-alert/site-alert.mjs";

const messageBlocks = ".usa-site-alert :is(.usa-alert__text, li)";

/** Whether the alert body paints its status icon, its ::before. */
const iconShown = (page) =>
  page.locator(alertBody).evaluate((body) => {
    const style = getComputedStyle(body, "::before");
    return style.display !== "none" && style.content !== "none";
  });

/**
 * The status icon is shown exactly when the variant has one, and no line of
 * text in the alert body overlaps it.
 */
async function expectIconClearOfText(page, variant) {
  const shown = await iconShown(page);
  expect(
    shown,
    "The status icon must be shown exactly when the story has one",
  ).toBe(alerts[variant].icon !== null);
  if (shown)
    await expectBeforeBoxClearOfText(page, {
      selector: alertBody,
      noun: "Site alert",
      part: "status icon",
    });
}

/**
 * Every block of text in the site alert and its text stay inside the
 * viewport, each sits on its own lines without running wider than its block,
 * and no line of one block overlaps a line of another. The heading sets 0.9
 * line-height, so its text ranges run taller than its lines and only the
 * line-by-line check applies to it. The paragraph and list items are also
 * checked as painted, unclipped and inside their blocks. Each block is scrolled
 * into view for its line-by-line check, which hit-tests it, so a message taller
 * than a zoomed window is checked block by block. Nothing scrolls horizontally
 * and the status icon stays clear of the text.
 */
export async function expectMessageFits(page, variant) {
  const count = alerts[variant].blocks.length;
  await expectInsideViewport(page, { selector: textBlocks, count });
  await expectLabelsFit(page, {
    selector: messageBlocks,
    noun: "Site alert",
    count: count - (alerts[variant].heading === null ? 0 : 1),
  });
  await expectTextBlocksApart(page, { selector: textBlocks });
  for (const index of alerts[variant].blocks.keys()) {
    const selector = `${textBlocks} >> nth=${index}`;
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expectTightLabelsFit(page, { selector, count: 1 });
  }
  await expectIconClearOfText(page, variant);
}

/**
 * Makes the heading and every block of the message long enough to wrap onto
 * more lines at 320px, keeping its links.
 */
export async function lengthenMessage(page) {
  await page.locator(textBlocks).evaluateAll((blocks) => {
    for (const block of blocks)
      block.append(" with more words added so that it wraps onto more lines");
  });
  await fontsSettled(page);
}
