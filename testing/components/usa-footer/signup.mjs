import { expect } from "vitest";
import { isFocused } from "#support/focus.mjs";
import { signupButton, signupField } from "#components/usa-footer/footer.mjs";

// The consumer sign-up example's error and status message elements. The
// error message sits in a plain wrapper the consumer hides.
const errorId = "signup-error";
const errorRegion = "#signup-error-region";
const errorMessage = `#${errorId}`;
export const statusMessage = "#signup-status";
export const validEmail = "name@example.com";
export const malformedEmail = "name@";

// The form submissions the fixture page has counted.
export const submissions = (page) =>
  page.evaluate(() => window.footerSubmissions);

/**
 * Replaces the sign-up field's value with `email` and submits the form with a
 * click on the Sign up button.
 */
export async function submitSignup(page, email) {
  await page.locator(signupField).fill(email);
  await page.locator(signupButton).click();
}

/** Submits the empty sign-up form and waits for its error to show. */
export async function showSignupError(page) {
  await submitSignup(page, "");
  await expect
    .poll(() => page.locator(errorRegion).isVisible(), {
      message: "The sign-up error must show",
    })
    .toBe(true);
}

/** Submits a valid address and waits for the status message's reply. */
export async function showSignupStatus(page) {
  await submitSignup(page, validEmail);
  await expect
    .poll(() => page.locator(statusMessage).innerText(), {
      message: "Sign-up status text",
    })
    .not.toBe("");
}

/**
 * The sign-up field is marked invalid, described by the shown error message,
 * which reads `message`, and focused, so the error is named in text where
 * the person is.
 */
export async function expectSignupError(page, message) {
  const field = page.locator(signupField);
  expect(
    await field.getAttribute("aria-invalid"),
    "The sign-up field's aria-invalid",
  ).toBe("true");
  expect(
    ((await field.getAttribute("aria-describedby")) ?? "").split(/\s+/),
    "The sign-up field must be described by the error message",
  ).toContain(errorId);
  expect(
    await page.locator(errorMessage).isVisible(),
    "The sign-up error message must be shown",
  ).toBe(true);
  expect(
    (await page.locator(errorMessage).innerText()).trim(),
    "Sign-up error text",
  ).toBe(message);
  expect(await isFocused(field), "The sign-up field must have focus").toBe(
    true,
  );
}

/**
 * The sign-up field is no longer marked invalid or described by an error, and
 * the error message is hidden.
 */
export async function expectSignupErrorCleared(page) {
  const field = page.locator(signupField);
  expect(
    await field.getAttribute("aria-invalid"),
    "The sign-up field's aria-invalid",
  ).toBeNull();
  expect(
    await field.getAttribute("aria-describedby"),
    "The sign-up field's aria-describedby",
  ).toBeNull();
  expect(
    await page.locator(errorRegion).isVisible(),
    "The sign-up error message must be hidden",
  ).toBe(false);
}

/**
 * The status message is one shown, polite, atomic status region, so a reply
 * written into it is announced whole without interrupting.
 */
export async function expectStatusRegion(page) {
  const status = page.locator(statusMessage);
  expect(await status.getAttribute("role"), "Status message role").toBe(
    "status",
  );
  expect(
    (await status.getAttribute("aria-live")) ?? "polite",
    "Status message aria-live",
  ).toBe("polite");
  expect(
    await status.getAttribute("aria-atomic"),
    "Status message aria-atomic",
  ).toBe("true");
  expect(
    await status.evaluate(
      (element) =>
        getComputedStyle(element).display !== "none" &&
        getComputedStyle(element).visibility === "visible" &&
        !element.closest("[aria-hidden='true']"),
    ),
    "The status message must be rendered and exposed",
  ).toBe(true);
  expect(await page.getByRole("status").count(), "Exposed status regions").toBe(
    1,
  );
}
