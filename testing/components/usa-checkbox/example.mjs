import { expect } from "vitest";
import { showError } from "#support/forms.mjs";

/** The shipped example's legend and choice labels. */
export const instruction = "Select any historical figure";
export const names = [
  "Sojourner Truth",
  "Frederick Douglass",
  "Booker T. Washington",
  "George Washington Carver",
];
/** The description inside the first tile label. */
export const description =
  "This is optional text that can be used to describe the label in more detail.";

/** The tile examples render the same choices with a "-2" id suffix. */
export const defaultIds = {
  truth: "check-historical-truth",
  douglass: "check-historical-douglass",
  washington: "check-historical-washington",
  carver: "check-historical-carver",
};
export const tileIds = {
  truth: "check-historical-truth-2",
  douglass: "check-historical-douglass-2",
  washington: "check-historical-washington-2",
  carver: "check-historical-carver-2",
};

export const isChecked = (page, id) => page.locator(`#${id}`).isChecked();

/**
 * Submits the empty validation form and expects the scripted error to be
 * visible and the Frederick Douglass checkbox marked invalid.
 */
export async function showRequiredError(page) {
  await showError(page, "checkbox");
  expect(
    await page
      .locator("#check-historical-douglass")
      .getAttribute("aria-invalid"),
  ).toBe("true");
}

/** Selects Frederick Douglass in the purchase example and opens the review. */
export async function openPurchaseReview(page) {
  await page.locator('label[for="check-historical-douglass"]').click();
  expect(await page.locator("#check-historical-douglass").isChecked()).toBe(
    true,
  );
  await page
    .getByRole("button", { name: "Review purchase", exact: true })
    .click();
  expect(await page.locator("#purchase-review").isVisible()).toBe(true);
  expect(await page.locator("#purchase-summary").innerText()).toBe(
    "Sojourner Truth, Frederick Douglass. Total: $20.",
  );
}
