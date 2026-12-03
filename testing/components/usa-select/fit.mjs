import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { selectId, selectLocator } from "#components/usa-select/select.mjs";

/**
 * The label is visible, uncut and inside its own box, the label and select
 * are inside the viewport, and the page never scrolls horizontally.
 */
export async function expectLabelAndSelectFit(page) {
  await expectInsideViewport(page, {
    selector: `.usa-label, #${selectId}`,
    count: 2,
  });
  await expectLabelsFit(page, {
    selector: ".usa-label",
    noun: "Select",
    count: 1,
  });
}

/**
 * Each option of the list, or the chosen option of a single select, has room
 * for its whole text inside the select's visible box. Chromium and WebKit
 * give option text no layout boxes, so the text is measured with a canvas in
 * the select's computed font and spacing.
 */
export async function expectOptionTextFits(page) {
  const cut = await selectLocator(page).evaluate((select) => {
    const style = getComputedStyle(select);
    const context = document.createElement("canvas").getContext("2d");
    context.font = style.font;
    context.letterSpacing = style.letterSpacing;
    context.wordSpacing = style.wordSpacing;
    const bounds = select.getBoundingClientRect();
    const visibleRight =
      bounds.left +
      select.clientLeft +
      select.clientWidth -
      Number.parseFloat(style.paddingRight);
    const options = select.multiple
      ? [...select.options]
      : [select.selectedOptions[0]];
    return options.flatMap((option) => {
      const text = context.measureText(option.text).width;
      let left = bounds.left + select.clientLeft;
      let right = visibleRight;
      if (select.multiple) {
        const row = option.getBoundingClientRect();
        const rowStyle = getComputedStyle(option);
        left = row.left + Number.parseFloat(rowStyle.paddingLeft);
        right = Math.min(
          row.right - Number.parseFloat(rowStyle.paddingRight),
          right,
        );
      } else left += Number.parseFloat(style.paddingLeft);
      return text > right - left
        ? [
            `"${option.text}" needs ${Math.ceil(text)}px and gets ${Math.floor(right - left)}px`,
          ]
        : [];
    });
  });
  expect(cut, cut.join("\n")).toEqual([]);
}
