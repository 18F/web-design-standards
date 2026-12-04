import { expect } from "vitest";
import { normalizeSpace } from "#support/text.mjs";
import { expectBorderAndRingContrast, paintedBorder } from "#support/color.mjs";
import {
  errorInput,
  errorTextarea,
  input,
  shippedError,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/** Each of `fields` has its border and its focus ring at 3:1 or more. */
export async function expectBordersAndRings(page, fields) {
  for (const field of fields)
    await expectBorderAndRingContrast(page, field, {
      previous: field.previous,
    });
}

/** What the error and success states change on the label, message and border. */
async function stateCues(page, field) {
  const element = page.locator(`#${field.id}`);
  const describedBy = await element.getAttribute("aria-describedby");
  return {
    message: describedBy
      ? normalizeSpace(await page.locator(`#${describedBy}`).innerText())
      : null,
    labelWeight: await page
      .locator(`label[for="${field.id}"]`)
      .evaluate((label) => Number(getComputedStyle(label).fontWeight)),
    borderWidth: (await paintedBorder(page, element)).width,
  };
}

/**
 * The error state must change more than color. Compared with the same field
 * in the default story, a message linked to the field appears, the label
 * turns bold and the painted border grows from 1px to 4px. `open` loads a
 * variant in `page`.
 */
export async function expectErrorNotColorAlone(page, open) {
  await open("default");
  const plain = [await stateCues(page, input), await stateCues(page, textarea)];
  await open("error");
  for (const [index, field] of [errorInput, errorTextarea].entries()) {
    const error = await stateCues(page, field);
    expect(
      [plain[index].message, error.message],
      `The error state must add a message to ${field.id}`,
    ).toEqual([null, shippedError]);
    expect(
      [plain[index].labelWeight, error.labelWeight],
      `The ${field.id} label must turn bold in the error state`,
    ).toEqual([400, 700]);
    expect(
      [plain[index].borderWidth, error.borderWidth],
      `The ${field.id} border must thicken in the error state`,
    ).toEqual([1, 4]);
  }
}

/**
 * The success state must change more than color. Compared with the same field
 * in the default story, the painted border grows from 1px to 4px. `open`
 * loads a variant in `page`.
 */
export async function expectSuccessNotColorAlone(page, open) {
  await open("default");
  const plain = [await stateCues(page, input), await stateCues(page, textarea)];
  await open("success");
  for (const [index, field] of [input, textarea].entries())
    expect(
      [plain[index].borderWidth, (await stateCues(page, field)).borderWidth],
      `The ${field.id} border must thicken in the success state`,
    ).toEqual([1, 4]);
}
