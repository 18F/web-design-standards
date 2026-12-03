import { describe } from "vitest";
import { test, expect } from "#components/usa-form/browser.mjs";
import { expectFocus, tabTo } from "#support/focus.mjs";
import { copyText } from "#support/forms.mjs";
import { validationErrors } from "#components/usa-form/fixture.mjs";
import {
  addressFields,
  before,
  city,
  fieldsOf,
  fillFields,
  forms,
  state,
  submitAddress,
  submitWithErrors,
  textOf,
  zip,
} from "#components/usa-form/form.mjs";

/** The fields the consumer validation checks, in DOM order. */
const checkedFields = [city, state, zip];

const recorded = (page) => page.evaluate(() => window.submissions);

/**
 * The instruction paragraph is visible, says what the asterisk means and
 * sits above the first label, and every asterisk in a label is an
 * abbreviation titled "required", the word the instruction uses.
 */
async function expectRequiredInstruction(page) {
  const instruction = page.locator("#form-example fieldset > p");
  expect(await instruction.isVisible(), "The instruction must be visible").toBe(
    true,
  );
  expect(await textOf(page, "#form-example fieldset > p")).toBe(
    forms["mailing-address"].instruction,
  );
  const [instructionBox, labelBox] = await Promise.all([
    instruction.boundingBox(),
    page.locator("#form-example label").first().boundingBox(),
  ]);
  expect(
    instructionBox.y + instructionBox.height,
    "Instruction bottom must be above the first label",
  ).toBeLessThanOrEqual(labelBox.y);
  const marks = await page
    .locator("#form-example label abbr")
    .evaluateAll((abbrs) =>
      abbrs.map((abbr) => [
        abbr.closest("label").htmlFor,
        abbr.textContent,
        abbr.title,
      ]),
    );
  expect(marks, "Asterisks in labels").toEqual([
    [city.id, "*", "required"],
    [state.id, "*", "required"],
  ]);
}

/**
 * Each checked field's message region is shown with its message, the field
 * is invalid and described by its message, and no other field is invalid.
 */
async function expectErrorsShown(page, ids) {
  for (const field of checkedFields) {
    const shown = ids.includes(field.id);
    const message = page.locator(`#${field.id}-error`);
    expect(
      await message.isVisible(),
      `The ${field.id} error message must be ${shown ? "shown" : "hidden"}`,
    ).toBe(shown);
    const input = page.locator(`#${field.id}`);
    expect(
      await input.getAttribute("aria-invalid"),
      `Value of aria-invalid on ${field.id}`,
    ).toBe(shown ? "true" : null);
    expect(
      await input.getAttribute("aria-describedby"),
      `Value of aria-describedby on ${field.id}`,
    ).toBe(shown ? `${field.id}-error` : null);
    if (shown)
      expect(await message.innerText(), `Error message of ${field.id}`).toBe(
        validationErrors[field.id],
      );
  }
  expect(
    await page.locator('#address-form [aria-invalid="true"]').count(),
    "Fields marked invalid",
  ).toBe(ids.length);
}

/**
 * Continue with City and State empty and a four-digit ZIP code shows each
 * of the three errors by its field, marks the fields invalid, moves focus to
 * City, the first, and records nothing.
 */
async function expectFailedSubmitIdentifiesErrors(page) {
  await submitWithErrors(page);
  await expectErrorsShown(page, [city.id, state.id, zip.id]);
  await expectFocus(page, city.id);
  expect(await recorded(page)).toEqual([]);
}

/**
 * The shown ZIP code error gives a five-digit and a ZIP+4 example, and the
 * shipped field's own pattern accepts each example and rejects the four
 * digits that caused the error.
 */
async function expectZipErrorSuggestsFix(page) {
  await submitWithErrors(page);
  const message = await page.locator(`#${zip.id}-error`).innerText();
  const examples = message.match(/\b\d{5}(?:-\d{4})?\b/g) ?? [];
  expect(
    examples.some((example) => example.length === 5),
    `The ZIP code error must give a five-digit example: "${message}"`,
  ).toBe(true);
  expect(
    examples.some((example) => example.length === 10),
    `The ZIP code error must give a ZIP+4 example: "${message}"`,
  ).toBe(true);
  const accepted = await page.locator(`#${zip.id}`).evaluate(
    (input, entries) => {
      const typed = input.value;
      const result = entries.map((entry) => {
        input.value = entry;
        return [entry, !input.validity.patternMismatch];
      });
      input.value = typed;
      return result;
    },
    [...examples, "2050"],
  );
  expect(accepted, "Entries the ZIP code pattern accepts").toEqual([
    ...examples.map((example) => [example, true]),
    ["2050", false],
  ]);
}

/** The values of the consumer address form's fields, by id. */
const addressValues = (page) =>
  page
    .locator("#address-form")
    .evaluate((form) =>
      Object.fromEntries(
        [...form.querySelectorAll("input, select")].map((field) => [
          field.id,
          field.value,
        ]),
      ),
    );

/**
 * After a failed submit, entering City, choosing State and correcting the
 * ZIP code clears every error, and Continue then records the address once.
 */
async function expectCorrectionClearsErrors(page) {
  await submitWithErrors(page);
  await fillFields(page, addressFields);
  await submitAddress(page);
  await expectErrorsShown(page, []);
  expect(await recorded(page)).toHaveLength(1);
  expect(await page.locator("#address-receipt").innerText()).toBe(
    "Address saved: 1600 Pennsylvania Ave NW, Washington, DC.",
  );
}

/**
 * With the keyboard alone, a complete address goes to review before it is
 * saved. Edit address returns to the form with every entry kept, a changed
 * city goes back to review, and only Save address records the corrected
 * address, once.
 */
async function expectReviewBeforeSave(page) {
  await fillFields(page, addressFields);
  const entered = await addressValues(page);
  await tabTo(page, '#address-form [type="submit"]', { from: `#${before}` });
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#address-summary").innerText()).toBe(
    "1600 Pennsylvania Ave NW, Suite 200, Washington, DC, 20500.",
  );
  expect(await recorded(page)).toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocus(page, "edit-address");
  await page.keyboard.press("Enter");
  await expectFocus(page, "mailing-address-1");
  expect(await addressValues(page), "Entries kept after Edit address").toEqual(
    entered,
  );
  expect(await page.locator("#address-receipt").innerText()).toBe("");

  await tabTo(page, `#${city.id}`);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("Arlington");
  await tabTo(page, '#address-form [type="submit"]');
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#address-summary").innerText()).toBe(
    "1600 Pennsylvania Ave NW, Suite 200, Arlington, DC, 20500.",
  );
  expect(await recorded(page)).toEqual([]);

  await tabTo(page, "#save-address");
  await page.keyboard.press("Enter");
  const saved = await recorded(page);
  expect(saved, "Recorded addresses").toHaveLength(1);
  expect(Object.fromEntries(saved[0])).toMatchObject({
    "mailing-address-1": "1600 Pennsylvania Ave NW",
    city: "Arlington",
    state: "DC",
    zip: "20500",
  });
  expect(await page.locator("#address-receipt").innerText()).toBe(
    "Address saved: 1600 Pennsylvania Ave NW, Arlington, DC.",
  );
}

/**
 * Records every input event's type and trust on the field `id`.
 */
const watchInput = (page, id) =>
  page.locator(`#${id}`).evaluate((element) => {
    window.inputs = [];
    element.addEventListener("input", (event) =>
      window.inputs.push([event.inputType, event.isTrusted]),
    );
  });

/**
 * Copies each field's sample entry, tabs to the field and pastes it with the
 * keyboard: each paste is a trusted paste that fills the field with exactly
 * the copied text. Then the show password button, pressed with Enter, shows
 * every password field as text holding what was pasted.
 */
async function expectPasteThenShow(page, variant) {
  for (const field of fieldsOf(variant)) {
    await copyText(page, field.keys);
    await tabTo(page, `#${field.id}`, { from: `#${before}` });
    await watchInput(page, field.id);
    await page.keyboard.press("ControlOrMeta+V");
    expect(
      await page.evaluate(() => window.inputs),
      `Input events on ${field.id}`,
    ).toEqual([["insertFromPaste", true]]);
    expect(
      await page.locator(`#${field.id}`).inputValue(),
      `Value of ${field.id} after paste`,
    ).toBe(field.keys);
  }
  await tabTo(page, ".usa-show-password");
  await page.keyboard.press("Enter");
  for (const field of forms[variant].toggle.controls) {
    const input = page.locator(`#${field.id}`);
    expect(await input.getAttribute("type"), `Type of ${field.id}`).toBe(
      "text",
    );
    expect(await input.inputValue(), `Value of ${field.id} once shown`).toBe(
      field.keys,
    );
  }
}

describe("mailing address variant", () => {
  test("[FM-E01] The instruction explains the required asterisk above the first field", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectRequiredInstruction(page);
  });
});

describe("consumer validation example", () => {
  test("[FM-E02] A failed submit shows each error by its field, marks it invalid and focuses the first", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await expectFailedSubmitIdentifiesErrors(page);
  });

  test("[FM-E03] The ZIP code error gives examples the field accepts", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await expectZipErrorSuggestsFix(page);
  });

  test("[FM-E04] Correcting each field clears its error and Continue saves the address once", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await expectCorrectionClearsErrors(page);
  });
});

describe("consumer review example", () => {
  test("[FM-E05] The address is reviewed, edited with its entries kept and saved only on request", async ({
    page,
    openForm,
  }) => {
    await openForm("review");
    await expectReviewBeforeSave(page);
  });
});

describe("sign in variant", () => {
  test("[FM-E06] Pasted credentials fill both fields and the show password button reveals the password", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectPasteThenShow(page, "sign-in");
  });
});

describe("reset password variant", () => {
  test("[FM-E06] Pasted passwords fill both fields and the show password button reveals both", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectPasteThenShow(page, "reset-password");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the instruction paragraph is hidden, so nothing on screen says
   * what the asterisk means.
   * Expected: the instruction check rejects the hidden instruction.
   */
  test(
    "[FM-E01] A page with the required instruction hidden fails the instruction check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await page.addStyleTag({
        content: "#form-example fieldset > p { display: none; }",
      });
      await expect(expectRequiredInstruction(page)).rejects.toThrow(
        "The instruction must be visible",
      );
    },
  );

  /**
   * Scenario: a second submit handler clears aria-invalid from every field
   * after the site's validation marks them.
   * Expected: the error check rejects City, shown in error but not invalid.
   */
  test(
    "[FM-E02] A form that leaves fields in error unmarked fails the error check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await page
        .locator("#address-form")
        .evaluate((form) =>
          form.addEventListener("submit", () =>
            form
              .querySelectorAll("[aria-invalid]")
              .forEach((field) => field.removeAttribute("aria-invalid")),
          ),
        );
      await expect(expectFailedSubmitIdentifiesErrors(page)).rejects.toThrow(
        "Value of aria-invalid on city",
      );
    },
  );

  /**
   * Scenario: the ZIP code error text is replaced with "Enter a valid ZIP
   * code.", which gives no example.
   * Expected: the suggestion check rejects the message without examples.
   */
  test(
    "[FM-E03] A ZIP code error without examples fails the suggestion check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await page.locator(`#${zip.id}-error`).evaluate((message) => {
        message.textContent = "Enter a valid ZIP code.";
      });
      await expect(expectZipErrorSuggestsFix(page)).rejects.toThrow(
        "The ZIP code error must give a five-digit example",
      );
    },
  );

  /**
   * Scenario: a second submit handler shows the City error again after
   * every submit, even once City is filled.
   * Expected: the correction check rejects the obsolete City error.
   */
  test(
    "[FM-E04] A form that keeps an error after correction fails the correction check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await page.locator("#address-form").evaluate((form) =>
        form.addEventListener("submit", () => {
          document.getElementById("city-error-region").hidden = false;
        }),
      );
      await expect(expectCorrectionClearsErrors(page)).rejects.toThrow(
        "The city error message must be hidden",
      );
    },
  );

  /**
   * Scenario: the address form also records the address each time it is
   * submitted for review.
   * Expected: the review check rejects the address recorded before Save
   * address.
   */
  test(
    "[FM-E05] A form that records the address before review fails the review check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("review");
      await page
        .locator("#address-form")
        .evaluate((form) =>
          form.addEventListener("submit", () =>
            window.submissions.push([...new FormData(form).entries()]),
          ),
        );
      await expect(expectReviewBeforeSave(page)).rejects.toThrow(
        /to deeply equal \[\]/,
      );
    },
  );

  /**
   * Scenario: the email field cancels every paste, as some sites do to
   * block password managers.
   * Expected: the paste check rejects the email field, which stays empty.
   */
  test(
    "[FM-E06] A sign-in form that blocks paste fails the paste check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await page
        .locator("#email")
        .evaluate((input) =>
          input.addEventListener("paste", (event) => event.preventDefault()),
        );
      await expect(expectPasteThenShow(page, "sign-in")).rejects.toThrow(
        "Input events on email",
      );
    },
  );
});
