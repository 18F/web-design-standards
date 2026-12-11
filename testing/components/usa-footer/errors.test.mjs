import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { signupMessages } from "#components/usa-footer/fixture.mjs";
import { signupField } from "#components/usa-footer/footer.mjs";
import {
  expectSignupError,
  expectSignupErrorCleared,
  malformedEmail,
  showSignupError,
  statusMessage,
  submitSignup,
  validEmail,
} from "#components/usa-footer/signup.mjs";

describe("consumer sign-up example", () => {
  test("[FT-E01] Submitting an empty address names the error in text and returns focus to the field", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await submitSignup(page, "");
    await expectSignupError(page, signupMessages.empty);
  });

  test("[FT-E02] Submitting a malformed address suggests the expected format", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await submitSignup(page, malformedEmail);
    await expectSignupError(page, signupMessages.malformed);
    expect(
      await page.locator(signupField).inputValue(),
      "Sign-up field value after the error",
    ).toBe(malformedEmail);
  });

  test("[FT-E03] Correcting the address clears the obsolete error", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await submitSignup(page, validEmail);
    await expectSignupErrorCleared(page);
    await expect
      .poll(() => page.locator(statusMessage).innerText(), {
        message: "Sign-up status text",
      })
      .toBe(signupMessages.thanks(validEmail));
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the consumer sign-up example with one detail broken, as each
 * control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: submit the empty form, then take the error message out of the
   * field's description and run the error check.
   * Expected: the check rejects the field no longer tied to its error.
   */
  test("[FT-E01] An error not tied to the field fails the error check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await page
      .locator(signupField)
      .evaluate((field) => field.removeAttribute("aria-describedby"));
    await expect(expectSignupError(page, signupMessages.empty)).rejects.toThrow(
      "The sign-up field must be described by the error",
    );
  });

  /**
   * Scenario: submit the empty form, then press Tab to move focus on to the
   * Sign up button and run the error check.
   * Expected: the check rejects the error that leaves focus away from the
   * field.
   */
  test("[FT-E01] An error that leaves focus on the button fails the error check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await page.keyboard.press("Tab");
    await expect(expectSignupError(page, signupMessages.empty)).rejects.toThrow(
      "The sign-up field must have focus",
    );
  });

  /**
   * Scenario: submit the empty form and correct it, then mark the field
   * invalid again and run the cleared error check.
   * Expected: the check rejects the obsolete invalid state.
   */
  test("[FT-E03] A field left invalid after correction fails the cleared error check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await submitSignup(page, validEmail);
    await page
      .locator(signupField)
      .evaluate((field) => field.setAttribute("aria-invalid", "true"));
    await expect(expectSignupErrorCleared(page)).rejects.toThrow(
      "The sign-up field's aria-invalid",
    );
  });
});
