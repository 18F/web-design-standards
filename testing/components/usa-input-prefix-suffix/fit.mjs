import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { expectAffixClearOfValue } from "#components/usa-input-prefix-suffix/paint.mjs";

/**
 * The labels are visible, uncut, not overlapping and inside the viewport,
 * each group, field, prefix icon and suffix sits inside the viewport width,
 * the page never scrolls horizontally and the first field's affix stays clear
 * of its typed value inside the field. `fields` lists every field the example
 * renders, each with one affix, and the first holds a typed value.
 * `screenshot` is passed to expectAffixClearOfValue.
 */
export async function expectTextAndFieldFit(page, fields, { screenshot } = {}) {
  await expectInsideViewport(page, {
    selector:
      ".usa-label, .usa-input-group, .usa-input-group input, .usa-input-prefix, .usa-input-suffix",
    count: fields.length * 4,
  });
  await expectLabelsFit(page, {
    selector: ".usa-label",
    noun: "Input prefix or suffix",
    count: fields.length,
  });
  await expectAffixClearOfValue(page, fields[0], { screenshot });
}
