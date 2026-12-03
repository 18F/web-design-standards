import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-form/browser.mjs";
import { validationErrors } from "#components/usa-form/fixture.mjs";
import {
  errorStoryFields,
  fieldsOf,
  submitWithErrors,
} from "#components/usa-form/form.mjs";

/**
 * Every text field of `variant` the form requires carries the engine's
 * required property. The protocol reports no required property for a
 * select, even one with the required attribute, so selects are left out.
 */
async function expectEngineRequired(page, variant) {
  const required = fieldsOf(variant).filter(
    (field) => field.required && field.role === "textbox",
  );
  expect(required.length, "Required fields").toBeGreaterThan(0);
  for (const field of required)
    expect(
      (await axProperties(page, `#${field.id}`)).required,
      `The ${field.id} field must be required in the accessibility tree`,
    ).toBe(true);
}

/**
 * Each field in error carries the engine's invalid property and, with
 * `described`, a description that lists its `<id>-error` message.
 */
async function expectEngineInvalid(page, ids, { described = false } = {}) {
  for (const id of ids) {
    const properties = await axProperties(page, `#${id}`);
    expect(
      properties.invalid,
      `The ${id} field must be invalid in the accessibility tree`,
    ).toBe("true");
    if (described)
      expect(
        properties.describedby ?? "",
        `The ${id} field must be described by its error`,
      ).toContain(`${id}-error`);
  }
}

/**
 * Corrects the error collection for the positive control: each field in
 * error gets aria-invalid="true".
 */
const markInvalid = (page) =>
  page.evaluate((ids) => {
    for (const id of ids)
      document.getElementById(id).setAttribute("aria-invalid", "true");
  }, errorStoryFields);

describe("sign in variant", () => {
  test("[FM-S14] The engine tree marks the email and password fields required", async ({
    page,
    openForm,
  }) => {
    await openForm("sign-in");
    await expectEngineRequired(page, "sign-in");
  });
});

describe("mailing address variant", () => {
  test("[FM-S14] The engine tree marks City required", async ({
    page,
    openForm,
  }) => {
    await openForm("mailing-address");
    await expectEngineRequired(page, "mailing-address");
  });
});

describe("error variant", () => {
  /**
   * No field sets aria-invalid, so the engine reports every one as valid.
   * Scenario: read the engine's invalid property for each field the error
   * collection styles as in error.
   * Expected: each is invalid.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-form/src/test/test-pattern/test-usa-form.twig
   */
  test(
    "[FM-S15] The engine tree marks each field in error invalid",
    { tags: ["FM-ERROR-STATE-MISSING"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await expectEngineInvalid(page, errorStoryFields);
    },
  );
});

describe("consumer validation example", () => {
  test("[FM-S15] The engine tree marks each field in error invalid and described by its error", async ({
    page,
    openForm,
  }) => {
    await openForm("validation");
    await submitWithErrors(page);
    await expectEngineInvalid(page, Object.keys(validationErrors), {
      described: true,
    });
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the sign-in email field loses its required attribute.
   * Expected: the engine required check rejects the email field.
   */
  test(
    "[FM-S14] An optional email field fails the engine required check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await page.locator("#email").evaluate((input) => {
        input.required = false;
      });
      await expect(expectEngineRequired(page, "sign-in")).rejects.toThrow(
        "The email field must be required in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the consumer form shows its errors, then City loses
   * aria-invalid.
   * Expected: the engine invalid check rejects City.
   */
  test(
    "[FM-S15] A field in error without aria-invalid fails the engine invalid check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await submitWithErrors(page);
      await page
        .locator("#city")
        .evaluate((input) => input.removeAttribute("aria-invalid"));
      await expect(
        expectEngineInvalid(page, Object.keys(validationErrors)),
      ).rejects.toThrow(
        "The city field must be invalid in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the consumer form shows its errors, then City loses
   * aria-describedby but keeps aria-invalid.
   * Expected: the engine invalid check rejects City, which its error no
   * longer describes.
   */
  test(
    "[FM-S15] A field in error not described by its error fails the engine invalid check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("validation");
      await submitWithErrors(page);
      await page
        .locator("#city")
        .evaluate((input) => input.removeAttribute("aria-describedby"));
      await expect(
        expectEngineInvalid(page, Object.keys(validationErrors), {
          described: true,
        }),
      ).rejects.toThrow("The city field must be described by its error");
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: each field the error collection styles as in error gets
   * aria-invalid="true".
   * Expected: the engine invalid check accepts the collection.
   */
  test(
    "[FM-S15] An error collection with aria-invalid fields passes the engine invalid check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await markInvalid(page);
      await expectEngineInvalid(page, errorStoryFields);
    },
  );
});
