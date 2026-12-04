import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { capture } from "#support/pixels.mjs";
import { expectValuePainted } from "#support/color.mjs";

const textSelector = "#text-input-example :is(.usa-label, .usa-error-message)";
const fieldSelector = "#text-input-example :is(.usa-input, .usa-textarea)";

/**
 * Each of `fields` holds its text, which fits the field's width and height
 * without scrolling inside it and paints readable pixels once the field is
 * scrolled into view. `screenshot` captures those pixels.
 */
async function expectTypedTextFits(page, fields, screenshot) {
  for (const field of fields) {
    const element = page.locator(`#${field.id}`);
    expect(await element.inputValue(), `${field.id} value`).toBe(field.text);
    const size = await element.evaluate((node) => ({
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
      scrollHeight: node.scrollHeight,
      clientHeight: node.clientHeight,
    }));
    expect(
      size.scrollWidth,
      `The text typed in ${field.id} must fit its width`,
    ).toBeLessThanOrEqual(size.clientWidth);
    expect(
      size.scrollHeight,
      `The text typed in ${field.id} must fit its height`,
    ).toBeLessThanOrEqual(size.clientHeight);
    await element.scrollIntoViewIfNeeded();
    await expectValuePainted(page, element, { screenshot });
  }
}

/**
 * The label of each of `fields` and the error message of each that has one
 * are visible, uncut, not overlapping and inside the viewport, every field
 * sits inside the viewport width, and the page never scrolls horizontally.
 * With `typed`, each field must also hold its text, fully inside the field
 * and painted; `screenshot` captures it, and a page under browser zoom
 * passes `zoomedCapture`.
 */
export async function expectTextAndFieldsFit(
  page,
  fields,
  { typed = false, screenshot = capture } = {},
) {
  await expectInsideViewport(page, {
    selector: `${textSelector}, ${fieldSelector}`,
    count: fields.length * 2 + fields.filter(({ errorId }) => errorId).length,
  });
  await expectLabelsFit(page, {
    selector: textSelector,
    noun: "Text input",
    count: fields.length + fields.filter(({ errorId }) => errorId).length,
  });
  if (typed) await expectTypedTextFits(page, fields, screenshot);
}
