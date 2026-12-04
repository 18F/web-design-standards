import { expectFocus } from "#support/focus.mjs";

/**
 * The Input story's fields: each one's id, visible label, the Tab stop before
 * it and text to type.
 */
export const input = {
  id: "input-type-text",
  label: "Text input label",
  previous: "before-text-input",
  text: "Jordan Lee",
};
export const textarea = {
  id: "input-type-textarea",
  label: "Text area label",
  previous: input.id,
  text: "First line\nSecond line",
};

/** The error story's fields, each with the id of the message linked to it. */
export const errorInput = { ...input, errorId: "input-error-message" };
export const errorTextarea = { ...textarea, errorId: "textarea-error-message" };

/** The error story's message, the same for both fields. */
export const shippedError = "Helpful error message";

/** The showcase's fields in source order. */
export const showcase = [
  { id: "input-type-text", label: "Text input label" },
  { id: "input-focus", label: "Text input focused" },
  {
    id: "input-error",
    label: "Text input error",
    errorId: "input-error-message",
  },
  { id: "input-success", label: "Text input success" },
  { id: "input-type-textarea", label: "Text area label" },
  { id: "input-disabled", label: "Text input disabled", disabled: true },
  {
    id: "input-type-textarea-disabled",
    label: "Text area disabled",
    disabled: true,
  },
  { id: "input-aria-disabled", label: "Text input aria-disabled" },
  {
    id: "input-type-textarea-aria-disabled",
    label: "Text area aria-disabled",
  },
];

/** The showcase fields Tab reaches, in order: every field not disabled. */
export const showcaseStops = showcase
  .filter((field) => !field.disabled)
  .map((field) => field.id);

/** Focuses the stop before `field`, then Tab must move focus to the field. */
export async function tabToField(page, field) {
  await page.locator(`#${field.previous}`).focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, field.id);
}

/** Tabs to `field` and types its text with real key presses. */
export async function typeInto(page, field) {
  await tabToField(page, field);
  await page.keyboard.type(field.text);
}

/** Types each field's text into the input, then the textarea. */
export async function fillFields(page) {
  await typeInto(page, input);
  await typeInto(page, textarea);
}
