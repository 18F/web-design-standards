import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";

/**
 * The shipped fields, from packages/usa-input-prefix-suffix/src: each input's
 * ID and label, which affix the group paints beside it and a value to type.
 * The prefix story renders the card number field, then the same field in its
 * error state unless a disabled state is set. The suffix story renders the
 * weight field, whose suffix spells the unit as "lbs.".
 */
export const card = {
  id: "example-input-prefix",
  label: "Credit card number",
  affix: "prefix",
  value: "4111111111111111",
};
export const errorCard = {
  id: "example-input-prefix-error",
  label: "Credit card number (Error)",
  affix: "prefix",
  value: "4111111111111111",
};
export const weight = {
  id: "example-input-suffix",
  label: "Weight, in pounds",
  affix: "suffix",
  unit: "lbs.",
  value: "180",
};

export const before = "before-input-prefix-suffix";
export const after = "after-input-prefix-suffix";

/** Tab reaches the card field from the sentinel and the error field from it. */
export const previousStop = (field) => (field === errorCard ? card.id : before);

export const input = (page, field) => page.locator(`#${field.id}`);
export const group = (page, field) =>
  page.locator(`.usa-input-group:has(> #${field.id})`);
export const affix = (page, field) =>
  group(page, field).locator(`.usa-input-${field.affix}`);
export const label = (page, field) => page.locator(`label[for="${field.id}"]`);

/**
 * Tabs from the sentinel to `field`, which must be within `limit` tab stops of
 * it.
 */
export const tabToField = (page, field, { limit = 2 } = {}) =>
  tabTo(page, `#${field.id}`, { from: `#${before}`, limit });

/**
 * Tabs to `field` and types its value one real key at a time, then expects
 * the field to hold exactly that value.
 */
export async function typeValue(page, field) {
  await tabToField(page, field);
  await page.keyboard.type(field.value);
  expect(await input(page, field).inputValue(), `${field.id} value`).toBe(
    field.value,
  );
}
