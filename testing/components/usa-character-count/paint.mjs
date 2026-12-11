import { expect } from "vitest";
import {
  expectBorderAndRingContrast,
  expectTabPaintsFieldRing,
  paintedBorder,
} from "#support/color.mjs";
import {
  countState,
  input,
  typeCount,
} from "#components/usa-character-count/count.mjs";

export const fieldLocator = (page, field) => page.locator(`#${field.id}`);

/** Tab reaches the input from the sentinel and the textarea from the input. */
const previousStop = (field) =>
  field === input ? "before-character-count" : input.id;

/**
 * Tab from the stop before `field` paints a complete ring around it. Returns
 * the painted ring color.
 */
export const expectTabPaintsFocusRing = (page, field) =>
  expectTabPaintsFieldRing(page, field, { previous: previousStop(field) });

/** Label, hint, typed text and painted count of `field`. */
export function textParts(page, field) {
  const root = page.locator(".usa-character-count").filter({
    has: fieldLocator(page, field),
  });
  return [
    page.locator(`label[for="${field.id}"]`),
    root.locator(".usa-hint:not(.usa-character-count__status)"),
    fieldLocator(page, field),
    root.locator(".usa-character-count__status"),
  ];
}

/**
 * The unfocused border, then the focus ring, each reach 3:1 against the
 * background next to them.
 */
export const expectBoundaryAndRingContrast = (page, field) =>
  expectBorderAndRingContrast(page, field, { previous: previousStop(field) });

/** What changes on the label, count and field border between the states. */
async function stateCues(page, field) {
  const [label, , element, status] = textParts(page, field);
  const weight = (locator) =>
    locator.evaluate((node) => Number(getComputedStyle(node).fontWeight));
  const border = await paintedBorder(page, element);
  return {
    text: await status.innerText(),
    labelWeight: await weight(label),
    statusWeight: await weight(status),
    borderWidth: border.width,
  };
}

/**
 * Going over the limit must change more than color. The count's words change,
 * the label and count turn bold and the painted field border grows from 1px
 * to 4px. Each is compared with the same field under the limit.
 */
export async function expectOverLimitNotColorAlone(page, field) {
  await typeCount(page, field, field.limit - 1);
  const under = await stateCues(page, field);
  // Measuring the border blurred the field. macOS has no End key for text
  // fields, so the caret returns to the end directly.
  await fieldLocator(page, field).evaluate((node) => {
    node.focus();
    node.setSelectionRange(node.value.length, node.value.length);
  });
  await page.keyboard.type("xy");
  await expect
    .poll(async () => (await countState(page, field)).visible)
    .toBe("1 character over limit");
  const over = await stateCues(page, field);
  expect(under.text).toBe("1 character left");
  expect(over.text).toBe("1 character over limit");
  expect(
    [under.labelWeight, over.labelWeight],
    "The label must turn bold over the limit",
  ).toEqual([400, 700]);
  expect(
    [under.statusWeight, over.statusWeight],
    "The count must turn bold over the limit",
  ).toEqual([400, 700]);
  expect(
    [under.borderWidth, over.borderWidth],
    "The field border must thicken over the limit",
  ).toEqual([1, 4]);
}
