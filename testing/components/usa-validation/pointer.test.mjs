import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  code,
  comment,
  expectSubmissions,
  submitButton,
  typeValue,
} from "#components/usa-validation/validation.mjs";

/**
 * Scenario: type the value that meets every requirement, press the mouse on
 * the submit button, then release it on the button or away from it.
 * Expected: the press alone submits nothing; release on the button submits
 * the value once; release away from it submits nothing.
 */
async function expectReleaseDecides(page, field, outside) {
  await typeValue(page, field, field.met);
  await pressAndRelease(page, submitButton(page), outside, () =>
    expectSubmissions(page, [], "Submissions while pressed"),
  );
  await nextFrames(page);
  await expectSubmissions(
    page,
    outside ? [] : [[[field.id, field.met]]],
    `Submissions after release ${outside ? "away" : "on the button"}`,
  );
}

/**
 * Scenario: measure the field and the submit button, and hit-test each
 * center and area.
 * Expected: the pointer reaches both at their centers, and each holds an
 * uncovered 24 by 24px square or is spaced from the other.
 */
async function expectTargetsMeetMinimum(page, field) {
  const controls = page.locator(`#${field.id}, .usa-form .usa-button`);
  const targets = await expectTargetSizeMinimum(controls, { minimumCount: 2 });
  expect(targets, "Validation targets").toHaveLength(2);
}

/**
 * Scenario: compare the field's accessible name with its visible label, and
 * the submit button's name with the text it shows, its value.
 * Expected: both names contain the visible text.
 */
async function expectVisibleTextInNames(page, field) {
  await expectLabelsInNames(page, {
    fields: [field.label],
    buttons: submitButton(page),
  });
  const text = (await submitButton(page).inputValue()).trim();
  expect(text, "Visible button text").not.toBe("");
  expect(
    await page.locator(".usa-form").getByRole("button", { name: text }).count(),
    `Buttons named with "${text}"`,
  ).toBe(1);
}

describe("default variant", () => {
  test("[VL-P01] A mouse press submits nothing until release on the button", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectReleaseDecides(page, code, false);
  });

  test("[VL-P01] A mouse release away from the button cancels the submission", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectReleaseDecides(page, code, true);
  });

  test("[VL-P02] The field and the button are at least 24px or spaced apart", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectTargetsMeetMinimum(page, code);
  });

  test("[VL-P02-narrow] The field and the button are at least 24px or spaced apart at 320px", async ({
    page,
    openValidation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openValidation("default");
    await expectTargetsMeetMinimum(page, code);
  });

  test("[VL-P03] The field and button names contain their visible label and text", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectVisibleTextInNames(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-P01] A mouse press submits nothing until release on the button", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectReleaseDecides(page, comment, false);
  });

  test("[VL-P01] A mouse release away from the button cancels the submission", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectReleaseDecides(page, comment, true);
  });

  test("[VL-P02] The field and the button are at least 24px or spaced apart", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectTargetsMeetMinimum(page, comment);
  });

  test("[VL-P02-narrow] The field and the button are at least 24px or spaced apart at 320px", async ({
    page,
    openValidation,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openValidation("textarea");
    await expectTargetsMeetMinimum(page, comment);
  });

  test("[VL-P03] The field and button names contain their visible label and text", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectVisibleTextInNames(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the code example's submit button submits its form on
   * mousedown.
   * Expected: the release check rejects the submission while the mouse is
   * still down.
   */
  test(
    "[VL-P01] A button that submits on mousedown fails the release check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await submitButton(page).evaluate((button) =>
        button.addEventListener(
          "mousedown",
          () => button.form.requestSubmit(),
          {
            once: true,
          },
        ),
      );
      await expect(expectReleaseDecides(page, code, true)).rejects.toThrow(
        "Submissions while pressed",
      );
    },
  );

  /**
   * Scenario: shrink the code example's submit button to 16 by 16px with no
   * padding, against the field.
   * Expected: the target size check rejects the button.
   */
  test(
    "[VL-P02] An undersized button fails the target size check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content:
          ".usa-form .usa-button { height: 16px !important; width: 16px !important; min-width: 0 !important; padding: 0 !important; margin-top: 0 !important; }",
      });
      await expect(expectTargetsMeetMinimum(page, code)).rejects.toThrow(
        /holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the code example's submit button gets aria-label "Send".
   * Expected: the label check rejects the name that lacks "Submit code".
   */
  test(
    "[VL-P03] A button name without its visible text fails the label check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await submitButton(page).evaluate((button) =>
        button.setAttribute("aria-label", "Send"),
      );
      await expect(expectVisibleTextInNames(page, code)).rejects.toThrow(
        'Buttons named with "Submit code"',
      );
    },
  );

  /**
   * Scenario: the code field gets aria-label "Enter text", which replaces the
   * name its label gives it.
   * Expected: the label check finds no field named with "Code".
   */
  test(
    "[VL-P03] A field name without its visible label fails the label check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page
        .locator(`#${code.id}`)
        .evaluate((field) => field.setAttribute("aria-label", "Enter text"));
      await expect(expectVisibleTextInNames(page, code)).rejects.toThrow(
        'Fields named with "Code"',
      );
    },
  );
});
