import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  errorInput,
  errorTextarea,
  input,
  shippedError,
  showcase,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/** Each field's label, and its error message when it has one, read as shipped. */
async function expectShippedWording(page, fields) {
  for (const field of fields) {
    expect(
      normalizeSpace(
        await page.locator(`label[for="${field.id}"]`).innerText(),
      ),
      `${field.id} label`,
    ).toBe(field.label);
    if (field.errorId)
      expect(
        normalizeSpace(await page.locator(`#${field.errorId}`).innerText()),
        `${field.id} error message`,
      ).toBe(shippedError);
  }
}

describe("default variant", () => {
  test(
    "[TI-C01] The labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTextInput }) => {
      await openTextInput("default");
      await expectShippedWording(page, [input, textarea]);
    },
  );
});

describe("error variant", () => {
  test(
    "[TI-C01] The labels and error messages carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await expectShippedWording(page, [errorInput, errorTextarea]);
    },
  );
});

describe("showcase variant", () => {
  test(
    "[TI-C01] The labels and error message carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTextInput }) => {
      await openTextInput("showcase");
      await expectShippedWording(page, showcase);
    },
  );
});
