import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { input, textarea } from "#components/usa-character-count/count.mjs";

const textSelector = ".usa-label, .usa-hint, .usa-character-count__status";

/**
 * Both labels, hints and painted counts are visible, uncut, not overlapping and
 * inside the viewport, both fields sit inside the viewport width, and the page
 * never scrolls horizontally.
 */
export async function expectTextAndFieldsFit(page) {
  await expectInsideViewport(page, {
    selector: `${textSelector}, #${input.id}, #${textarea.id}`,
  });
  await expectLabelsFit(page, {
    selector: textSelector,
    noun: "Character count",
    count: 6,
  });
}
