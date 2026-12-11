import {
  expectBeforeBoxClearOfText,
  expectLabelsFit,
} from "#support/layout.mjs";

/**
 * Every checkbox label is painted, unclipped, clear of the others and inside
 * the viewport.
 */
export const expectCheckboxLabelsFit = (page) =>
  expectLabelsFit(page, {
    selector: ".usa-checkbox__label",
    noun: "Checkbox",
  });

/**
 * Every legend, label, hint and visible error in the example is painted,
 * unclipped and clear of the others, and the page needs no horizontal
 * scrolling. `count` is the number of text blocks the fixture must show.
 */
export const expectTextBlocksFit = (page, count) =>
  expectLabelsFit(page, {
    selector:
      "#checkbox-example legend, #checkbox-example .usa-checkbox__label, #checkbox-hint, #checkbox-error-region:not([hidden]) #checkbox-error",
    noun: "Checkbox text",
    count,
  });

/** The multi-column test pattern places four checkboxes in a USWDS grid row. */
const gridLabels = ".grid-row .usa-checkbox__label";

/** The four grid labels are painted, unclipped and clear of each other. */
export const expectGridLabelsFit = (page) =>
  expectLabelsFit(page, {
    selector: gridLabels,
    noun: "Checkbox grid",
    count: 4,
  });

/** The number of distinct columns the grid labels occupy. */
export const gridColumns = (page) =>
  page
    .locator(gridLabels)
    .evaluateAll(
      (labels) =>
        new Set(
          labels.map((label) => Math.round(label.getBoundingClientRect().left)),
        ).size,
    );

/** No checkbox label's painted ::before indicator box overlaps its text. */
export const expectIndicatorsClearOfText = (page) =>
  expectBeforeBoxClearOfText(page, {
    selector: "#checkbox-example .usa-checkbox__label",
  });
