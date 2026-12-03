import { expect } from "vitest";
import {
  expectBorderContrast,
  expectEdgeContrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  expectPaintContrast,
  expectTextContrast,
  paintRemovedBy,
  solidColors,
} from "#support/color.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import {
  fieldLocator,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

/**
 * Focuses the control before the example, then runs `check` twice. Each
 * check presses Tab once, reaching the field and then the submit button.
 */
async function eachTabStop(page, check) {
  await page.locator("#before-validation").focus();
  for (let step = 0; step < 2; step += 1) await check();
}

/**
 * Scenario: Tab from the control before the example onto the field and then
 * the submit button, comparing a screenshot with every outline hidden, taken
 * before each Tab, with one after.
 * Expected: each control paints its focus ring on all four sides.
 */
export async function expectFocusRingsPainted(page) {
  await eachTabStop(page, async () => {
    const before = await unfocusedShot(page);
    await page.keyboard.press("Tab");
    await fontsSettled(page);
    await expectFocusPaintedOnFocused(page, before);
  });
}

/**
 * Scenario: Tab onto the field and then the submit button, sampling the
 * colors just inside and just outside each ring.
 * Expected: each ring contrasts at least 3:1 with both.
 */
export async function expectFocusRingsContrast(page) {
  await eachTabStop(page, async () => {
    await page.keyboard.press("Tab");
    await fontsSettled(page);
    await expectFocusRingContrastOnFocused(page);
  });
}

/** CSS that hides the mark area beside `requirement`'s item. */
const hideMark = (field, requirement) =>
  `#${field.listId} [data-validator="${requirement.validator}"]::before { visibility: hidden !important; }`;

/**
 * Scenario: with `value` typed, screenshot the requirement box with and
 * without each item's mark area. The mark hangs left of its item, so the box
 * is the crop.
 * Expected: each requirement the value meets paints a check mark that
 * contrasts at least 3:1 with the box behind it, and each unmet requirement
 * paints nothing there, so the state shows by shape and not color alone.
 */
async function expectMarksShowState(page, field, value) {
  const box = page.locator(".usa-alert").filter({
    has: page.locator(`#${field.listId}`),
  });
  for (const requirement of field.requirements) {
    const hide = hideMark(field, requirement);
    if (requirement.pattern.test(value)) {
      await expectPaintContrast(
        page,
        box,
        hide,
        `Check mark on "${requirement.text}"`,
      );
      continue;
    }
    expect(
      (await paintRemovedBy(page, box, hide)).count,
      `Pixels painted beside unmet "${requirement.text}"`,
    ).toBe(0);
  }
}

/**
 * Scenario: read each item's mark area before typing, with every
 * requirement met and with every requirement unmet again.
 * Expected: only met requirements paint a check mark, at least 3:1 against
 * the requirement box.
 */
export async function expectMarksFollowValue(page, field) {
  await expectMarksShowState(page, field, "");
  for (const value of [field.met, field.unmet]) {
    await typeValue(page, field, value);
    await expectMarksShowState(page, field, value);
  }
}

/**
 * Scenario: read the field's border against the form and sample the submit
 * button's edges against the page around them.
 * Expected: the border and the button's edge each contrast at least 3:1 with
 * the surface around them, so both controls show where they are.
 */
export async function expectBoundaries(page, field) {
  const { background } = await solidColors(page.locator(".usa-fieldset"));
  await expectBorderContrast(fieldLocator(page, field), {
    against: background,
  });
  await expectEdgeContrast(page, submitButton(page), "Submit button", {
    neighbors: ".usa-button",
  });
}

/**
 * Scenario: in a forced palette, read the field border and the submit
 * button's edges against the page, then the button's value.
 * Expected: the border and the edges contrast at least 3:1 with the page and
 * the value at least 4.5:1 with the button.
 */
export async function expectForcedBoundaries(page, field) {
  await expectBoundaries(page, field);
  await expectTextContrast(submitButton(page), { state: "forced colors" });
}
