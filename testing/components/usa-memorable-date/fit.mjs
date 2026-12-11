import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { groupHintId } from "#components/usa-memorable-date/date.mjs";

/** The legend, visible group hint and the three labels. */
const visibleText = `.usa-legend, #${groupHintId}, .usa-label`;

/**
 * The legend, group hint and labels are visible, uncut, not overlapping and
 * inside the viewport, the three fields sit inside the viewport width and the
 * page never scrolls horizontally. The fields' own hints are visually hidden,
 * so only the screen reader lanes read them.
 */
export async function expectTextAndFieldsFit(page) {
  await expectInsideViewport(page, {
    selector: `${visibleText}, .usa-select, .usa-input`,
    count: 8,
  });
  await expectLabelsFit(page, {
    selector: visibleText,
    noun: "Memorable date",
    count: 5,
  });
}
