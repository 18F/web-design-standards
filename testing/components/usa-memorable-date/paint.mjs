import {
  expectBorderAndRingContrast,
  expectValuePainted,
} from "#support/color.mjs";
import {
  before,
  fields,
  month,
  tabToField,
} from "#components/usa-memorable-date/date.mjs";

/**
 * The stop Tab reaches `field` from: the sentinel for the month, the field
 * before it for the others.
 */
export const previousStop = (field) =>
  field === month ? before : fields[fields.indexOf(field) - 1].id;

/** Each field in `list` has a border and focus ring at 3:1 with the page. */
export async function expectAllBoundaryAndRingContrast(page, list = fields) {
  for (const field of list)
    await expectBorderAndRingContrast(page, field, {
      previous: previousStop(field),
    });
}

/**
 * The month border and focus ring contrast at least 3:1 with the page, and
 * once a month is chosen with type-ahead the focused select still paints its
 * value.
 */
export async function expectMonthShownWhileFocused(page) {
  await expectBorderAndRingContrast(page, month, {
    previous: previousStop(month),
  });
  await tabToField(page, month);
  await page.keyboard.type(month.keys);
  await expectValuePainted(page, page.locator(`#${month.id}`));
}
