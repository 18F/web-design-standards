import {
  expectBorderAndRingContrast,
  expectBoundaryContrast,
  expectFocusRingSurroundContrast,
  expectKeyPaintsFocus,
  solidColors,
} from "#support/color.mjs";
import { capture, fieldCrop } from "#support/pixels.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { before, fieldsOf, submitButton } from "#components/usa-form/form.mjs";

/**
 * The stop Tab reaches each field of `variant` from: the sentinel before the
 * first field, the field before it for the rest. No story puts a button
 * between two fields.
 */
export const previousStop = (variant, field) => {
  const fields = fieldsOf(variant);
  const index = fields.indexOf(field);
  return index === 0 ? before : fields[index - 1].id;
};

export const toggle = "#form-example .usa-show-password";
export const submit = '#form-example [type="submit"]';
export const link = "#form-example form a";

/**
 * Each move puts focus on `from`, then one press of `key` must move it onto
 * `to` and paint a ring around it. With `contrast`, the ring must also
 * contrast at least 3:1 with the gap inside it and the surface beyond it,
 * and failures name the control by its text. The last field's own ring
 * covers the top edge of the show password button's ring, so that button is
 * reached with Shift+Tab from the submit button.
 */
export async function expectControlRings(
  page,
  moves,
  { contrast = false } = {},
) {
  for (const { from, key, to } of moves) {
    await page.locator(from).focus();
    await expectKeyPaintsFocus(page, to, key);
    if (!contrast) continue;
    const control = page.locator(to);
    await expectFocusRingSurroundContrast(
      page,
      control,
      normalizeSpace(await control.innerText()),
      { neighbors: ".usa-button" },
    );
  }
}

/** Reaches the show password button, submit button and any link in turn. */
export const controlMoves = (hasLink) => [
  { from: submit, key: "Shift+Tab", to: toggle },
  { from: toggle, key: "Tab", to: submit },
  ...(hasLink ? [{ from: submit, key: "Tab", to: link }] : []),
];

/** Each text field's border and focus ring contrast at least 3:1. */
export async function expectFieldBoundaries(page, variant) {
  for (const field of fieldsOf(variant)) {
    // The border is read before Tab scrolls the field into view.
    await page.locator(`#${field.id}`).scrollIntoViewIfNeeded();
    await expectBorderAndRingContrast(page, field, {
      previous: previousStop(variant, field),
    });
  }
}

/**
 * In forced colors, the sign-in fields' borders and focus rings, the submit
 * button's edge, and the focus rings of the show password button, submit
 * button and link stay visible, each contrasting at least 3:1.
 */
export async function expectForcedSignIn(page) {
  await expectFieldBoundaries(page, "sign-in");
  const button = submitButton(page);
  const { background } = await solidColors(page.locator("#form-example form"));
  expectBoundaryContrast(
    await capture(page, await fieldCrop(button, 0)),
    background,
  );
  await expectControlRings(page, controlMoves(true), { contrast: true });
}
