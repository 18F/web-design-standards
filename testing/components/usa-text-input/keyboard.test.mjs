import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import {
  expectNoContextChange,
  expectNoLoggedChange,
  observeWindowRequests,
  watchContext,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import {
  fillFields,
  input,
  showcaseStops,
  tabToField,
  textarea,
  typeInto,
} from "#components/usa-text-input/fields.mjs";

const fieldIds = [input.id, textarea.id];

/**
 * Tab from the sentinel visits each id in turn and then the next control, and
 * Shift+Tab walks back out the same way.
 */
async function expectTabThrough(page, ids) {
  await page.locator("#before-text-input").focus();
  await expectFocusSequence(page, "Tab", [...ids, "after-text-input"]);
  await expectFocusSequence(page, "Shift+Tab", [
    ...[...ids].reverse(),
    "before-text-input",
  ]);
}

/** Expects each field to hold exactly `values`, by field id. */
async function expectValues(page, values) {
  for (const [id, value] of Object.entries(values))
    expect(await page.locator(`#${id}`).inputValue(), `${id} value`).toBe(
      value,
    );
}

/**
 * Typed text fills the input, where Enter adds nothing, and Enter in the
 * textarea starts a new line.
 */
async function expectTypingFillsFields(page) {
  await typeInto(page, input);
  await page.keyboard.press("Enter");
  await typeInto(page, textarea);
  await expectValues(page, {
    [input.id]: input.text,
    [textarea.id]: textarea.text,
  });
}

/**
 * Tab moves focus from the sentinel into the input, then the textarea, and
 * nothing else changes.
 */
async function expectFocusChangesNothing(page) {
  await page.locator(`#${input.previous}`).focus();
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
  });
  const changes = await page.evaluate(() => window.contextChanges);
  expect(changes.join("; "), "Context changes").toBe(
    `focus ${input.id}; focus ${textarea.id}`,
  );
  await expectFocus(page, textarea.id);
}

/**
 * Typing the field's text fills it, and nothing submits, navigates or moves
 * focus.
 */
async function expectTypingChangesNothing(page, field) {
  await tabToField(page, field);
  await watchContext(page);
  await expectNoContextChange(page, () => page.keyboard.type(field.text));
  await expectNoLoggedChange(page, field);
  await expectValues(page, { [field.id]: field.text });
}

describe("default variant", () => {
  test("[TI-K01] Tab and Shift+Tab move through both fields in source order", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectTabThrough(page, fieldIds);
  });

  test("[TI-K02] Tab and Shift+Tab leave both fields once they hold text", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await fillFields(page);
    await expectTabThrough(page, fieldIds);
  });

  test("[TI-K03] Typing fills each field and Enter starts a new line only in the textarea", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await expectTypingFillsFields(page);
  });

  test("[TI-K06] Focusing either field with Tab does not submit, navigate or move focus", async ({
    page,
    openTextInput,
  }) => {
    await observeWindowRequests(page);
    await openTextInput("default");
    await expectFocusChangesNothing(page);
  });

  test("[TI-K07] Typing in the input does not submit, navigate or move focus", async ({
    page,
    openTextInput,
  }) => {
    await observeWindowRequests(page);
    await openTextInput("default");
    await expectTypingChangesNothing(page, input);
  });

  test("[TI-K07] Typing lines in the textarea does not submit, navigate or move focus", async ({
    page,
    openTextInput,
  }) => {
    await observeWindowRequests(page);
    await openTextInput("default");
    await expectTypingChangesNothing(page, textarea);
  });
});

describe("error variant", () => {
  test("[TI-K01] Tab and Shift+Tab move through both fields in source order", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectTabThrough(page, fieldIds);
  });

  test("[TI-K02] Tab and Shift+Tab leave both fields once they hold text", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await fillFields(page);
    await expectTabThrough(page, fieldIds);
  });

  test("[TI-K03] Typing fills each field and Enter starts a new line only in the textarea", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectTypingFillsFields(page);
  });
});

describe("disabled variant", () => {
  test("[TI-K04] Tab and Shift+Tab skip both disabled fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("disabled");
    await expectTabThrough(page, []);
  });
});

describe("aria-disabled variant", () => {
  test("[TI-K05] Tab and Shift+Tab still reach both aria-disabled fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectTabThrough(page, fieldIds);
  });
});

describe("showcase variant", () => {
  test("[TI-K01] Tab and Shift+Tab move through every field not disabled in source order", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectTabThrough(page, showcaseStops);
  });
});

describe("success configuration", () => {
  test("[TI-K01] Tab and Shift+Tab move through both fields in source order", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await expectTabThrough(page, fieldIds);
  });

  test("[TI-K02] Tab and Shift+Tab leave both fields once they hold text", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await fillFields(page);
    await expectTabThrough(page, fieldIds);
  });
});

describe("consumer review example", () => {
  test("[TI-K07] Typing in either field does not submit, navigate or move focus", async ({
    page,
    openTextInput,
  }) => {
    await observeWindowRequests(page);
    await openTextInput("review");
    await expectTypingChangesNothing(page, input);
    await expectTypingChangesNothing(page, textarea);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the input moves focus on to the textarea as soon as it gets
   * focus.
   * Expected: the check logs the moved focus and rejects the Tab.
   */
  test(
    "[TI-K06] A field that moves focus on focus fails the context change check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await observeWindowRequests(page);
      await openTextInput("default");
      await page
        .locator(`#${input.id}`)
        .evaluate((field) =>
          field.addEventListener("focus", () =>
            document.querySelector("#input-type-textarea").focus(),
          ),
        );
      await expect(expectFocusChangesNothing(page)).rejects.toThrow(
        "Context changes: expected 'focus input-type-textarea; focus",
      );
    },
  );

  /**
   * Scenario: the review form's input submits the form on the keyup of every
   * typed character.
   * Expected: the check logs the submission and rejects the typing.
   */
  test(
    "[TI-K07] A field that submits on keyup fails the context change check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await observeWindowRequests(page);
      await openTextInput("review");
      await page.locator(`#${input.id}`).evaluate((field) =>
        field.addEventListener("keyup", (event) => {
          if (event.key.length === 1) field.form.requestSubmit();
        }),
      );
      await expect(expectTypingChangesNothing(page, input)).rejects.toThrow(
        "Context changes: expected 'submit usa-form",
      );
    },
  );
});
