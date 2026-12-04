import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { pauseClock } from "#support/isolation.mjs";

/**
 * The two shipped stories: a code input with an uppercase and a number
 * requirement, and a comment textarea that cannot be empty. `unmet` and `met`
 * are values that leave every requirement unmet or meet them all. `noun`
 * names what the form collects.
 */
export const code = {
  variant: "default",
  id: "code",
  legend: "Enter a code",
  heading: "Code requirements",
  listId: "validate-code",
  label: "Code",
  noun: "code",
  requirements: [
    {
      validator: "uppercase",
      text: "Use at least one uppercase character",
      pattern: /[A-Z]/,
    },
    { validator: "numerical", text: "Use at least one number", pattern: /\d/ },
  ],
  unmet: "a",
  met: "A1",
};
export const comment = {
  variant: "textarea",
  id: "comment",
  legend: "Enter a comment",
  heading: "Comment requirements",
  listId: "validate-comment",
  label: "Comment",
  noun: "comment",
  requirements: [
    { validator: "empty", text: "Cannot be empty", pattern: /\S/ },
  ],
  unmet: " ",
  met: "x",
};
export const fields = [code, comment];

/**
 * packages/uswds-core/src/js/utils/validate-input.js writes the screen-reader
 * summary 1000 ms after each input event.
 */
export const statusPause = 1000;

export const fieldLocator = (page, field) => page.locator(`#${field.id}`);
export const submitButton = (page) => page.locator(".usa-form .usa-button");
export const statusId = (field) => `${field.id}-sr-summary`;

/** The item name USWDS gives a requirement for `value`. */
export const itemName = (requirement, value) =>
  `${requirement.text} status ${requirement.pattern.test(value) ? "complete" : "incomplete"}`;

/** The screen-reader summary USWDS writes for `value`. */
export const summaryFor = (field, value) =>
  field.requirements
    .map((requirement) => `${itemName(requirement, value)}. `)
    .join("");

/**
 * The field's value, each requirement item's check class, aria-label and
 * text, and the screen-reader summary, read from the elements USWDS JS
 * changes.
 */
export const validationState = (page, field) =>
  fieldLocator(page, field).evaluate((element) => {
    const list = document.getElementById(element.dataset.validationElement);
    const status = document.getElementById(`${element.id}-sr-summary`);
    return {
      value: element.value,
      items: [...list.querySelectorAll(".usa-checklist__item")].map((item) => ({
        checked: item.classList.contains("usa-checklist__item--checked"),
        label: item.getAttribute("aria-label").trim(),
      })),
      status: status?.textContent ?? null,
    };
  });

/**
 * The field's accessible description: the text of each element its
 * aria-describedby names, in order, whitespace collapsed.
 */
export const fieldDescription = async (page, field) =>
  normalizeSpace(
    await fieldLocator(page, field).evaluate((element) =>
      (element.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" "),
    ),
  );

/** The state USWDS shows once `value` is typed, before the summary is due. */
export const itemsFor = (field, value) =>
  field.requirements.map((requirement) => ({
    checked: requirement.pattern.test(value),
    label: itemName(requirement, value),
  }));

/**
 * Tabs from the sentinel until `field` has focus. Nothing before the field is
 * a tab stop.
 */
export const tabToField = (page, field) =>
  tabTo(page, `#${field.id}`, { from: "#before-validation", limit: 3 });

/**
 * Pauses the page clock before navigation, so the 1000 ms summary timer fires
 * only when a test advances it, then opens `field`'s story.
 */
export async function openPaused(page, openValidation, field) {
  await pauseClock(page);
  await openValidation(field.variant);
}

/**
 * Records the text of every write to `field`'s screen-reader summary from now
 * on, one entry per write.
 */
export async function recordStatusWrites(page, field) {
  await page.locator(`#${statusId(field)}`).evaluate((status) => {
    window.statusWrites = [];
    new window.MutationObserver((records) => {
      for (const record of records)
        window.statusWrites.push(
          [...record.addedNodes].map((node) => node.textContent).join(""),
        );
    }).observe(status, { childList: true, characterData: true });
  });
}

export const statusWrites = (page) => page.evaluate(() => window.statusWrites);

/** The form submissions the consumer script recorded, as field entries. */
export const submissions = (page) => page.evaluate(() => window.submissions);

/** Exactly `expected` submissions have been recorded, in order. */
export async function expectSubmissions(page, expected, description) {
  expect(await submissions(page), description).toEqual(expected);
}

/**
 * Types `value` into `field` on the real clock and waits for the summary to
 * settle, so the list and the status are in their final state.
 */
export async function typeValue(page, field, value) {
  await tabToField(page, field);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(value);
  expect(await fieldLocator(page, field).inputValue(), "Field value").toBe(
    value,
  );
  await expect
    .poll(async () => (await validationState(page, field)).status, {
      timeout: statusPause + 2000,
    })
    .toBe(summaryFor(field, value));
}
