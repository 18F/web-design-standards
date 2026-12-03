import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";
import { showError } from "#support/forms.mjs";

describe("consumer validation example", () => {
  test("[CB-E01] Required selection has visible instructions and a programmatic hint", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    const input = page.locator("#check-historical-douglass");
    expect(await input.getAttribute("required")).not.toBeNull();
    expect(await input.getAttribute("aria-describedby")).toBe("checkbox-hint");
    expect(await page.locator("#checkbox-hint").innerText()).toBe(
      "Select Frederick Douglass to continue.",
    );
    expect(await page.locator("#checkbox-hint").isVisible()).toBe(true);
  });

  test("[CB-E02] Submitting without the required choice identifies the error and how to fix it", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    const input = page.locator("#check-historical-douglass");
    expect(await input.getAttribute("aria-invalid")).toBe("true");
    expect(await input.getAttribute("aria-describedby")).toBe(
      "checkbox-hint checkbox-error",
    );
    expect(await page.locator("#checkbox-error").isVisible()).toBe(true);
    expect(await page.locator("#checkbox-error").innerText()).toBe(
      "Select Frederick Douglass before continuing.",
    );
    await expectFocus(page, "check-historical-douglass");
  });

  test("[CB-E03] Correcting the invalid choice with Space clears the obsolete error", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await showError(page, "checkbox");
    await page.keyboard.press("Space");
    const input = page.locator("#check-historical-douglass");
    expect(await input.isChecked()).toBe(true);
    expect(await input.getAttribute("aria-invalid")).toBeNull();
    expect(await input.getAttribute("aria-describedby")).toBe("checkbox-hint");
    expect(await page.locator("#checkbox-error").isVisible()).toBe(false);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    expect(await input.getAttribute("aria-invalid")).toBe("false");
    expect(await page.locator("#checkbox-error").isVisible()).toBe(false);
  });
});

describe("consumer purchase example", () => {
  test("[CB-E04] Review and correction precede explicit purchase confirmation", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("transaction");
    expect(await page.locator("#purchase-instructions").innerText()).toContain(
      "Each portrait costs $10",
    );
    expect(await page.locator("#purchase-receipt").innerText()).toBe("");
    // Reach Review using only the keyboard, including traversing the choices.
    await pressTimes(page, "Tab", 5);
    expect(await page.locator(":focus").innerText()).toBe("Review purchase");
    await page.keyboard.press("Enter");
    expect(await page.locator("#purchase-summary").innerText()).toBe(
      "Sojourner Truth. Total: $10.",
    );
    expect(await page.locator("#purchase-receipt").innerText()).toBe("");
    await expectFocus(page, "review-heading");
    await page.keyboard.press("Tab");
    expect(await page.locator(":focus").innerText()).toBe("Change selection");
    await page.keyboard.press("Enter");
    await pressTimes(page, "Shift+Tab", 2);
    expect(await page.locator(":focus").getAttribute("value")).toBe(
      "frederick-douglass",
    );
    await page.keyboard.press("Space");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("Enter");
    expect(await page.locator("#purchase-summary").innerText()).toBe(
      "Sojourner Truth, Frederick Douglass. Total: $20.",
    );
    expect(await page.locator("#purchase-receipt").innerText()).toBe("");
    await pressTimes(page, "Tab", 2);
    expect(await page.locator(":focus").innerText()).toBe("Confirm purchase");
    await page.keyboard.press("Enter");
    expect(await page.locator("#purchase-receipt").innerText()).toBe(
      "Purchase confirmed. Sojourner Truth, Frederick Douglass. Total: $20.",
    );
  });
});
