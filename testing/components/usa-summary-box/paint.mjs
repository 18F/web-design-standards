import {
  expectFocusPaintedThroughLinks,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  expectEachLinkOnOneLine,
  labels,
  links,
  viewports,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the summary box through every link, comparing screenshots
 * before and after each Tab.
 * Expected: every link paints its focus ring color around its label, on
 * each line of a link that wraps. Each failure starts with the viewport
 * width.
 */
export async function expectFocusPaintedOnEveryLink(page, sizes = viewports) {
  await expectFocusPaintedThroughLinks(page, labels, sizes, {
    walk: { name: "summary-box", selector: links },
    paint: async () => ({ lineEnds: true }),
  });
}

/**
 * Scenario: at 1280px, where every link fits on one line, screenshot each
 * link idle and hovered.
 * Expected: an underline runs across each label in both states, so a link is
 * told apart from the sentence around it without color.
 */
export async function expectEachLinkUnderlined(page) {
  await page.setViewportSize(desktopContext.viewport);
  await expectEachLinkOnOneLine(page);
  const all = page.locator(links);
  for (const [index, label] of labels.entries())
    await expectUnderlinePainted(page, all.nth(index), `"${label}" idle`);
  for (const [index, label] of labels.entries()) {
    await all.nth(index).hover();
    await expectUnderlinePainted(page, all.nth(index), `"${label}" hovered`);
  }
  await page.mouse.move(0, 0);
}
