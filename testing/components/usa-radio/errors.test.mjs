import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";

/**
 * Tabs to Continue and presses Space with nothing selected.
 */
async function emptySubmit(page) {
  await pressTimes(page, "Tab", 3);
  expect(await page.locator(":focus").innerText()).toBe("Continue");
  await page.keyboard.press("Space");
}

/**
 * The validation example holds the four shipped radios and no other inputs.
 * Each is required and described by the hint.
 */
async function expectEachRadioRequiredAndDescribedByHint(page) {
  expect(await page.locator("input").count()).toBe(4);
  for (const input of await page.locator("input").all()) {
    expect(await input.getAttribute("required")).not.toBeNull();
    expect(await input.getAttribute("aria-describedby")).toBe("radio-hint");
    expect((await input.ariaSnapshot()).toLowerCase()).toContain("radio");
  }
}

async function expectEachEnabledRadioInvalidAndDescribedByError(page) {
  expect(await page.locator("input:not(:disabled)").count()).toBe(3);
  for (const input of await page.locator("input:not(:disabled)").all()) {
    expect(await input.getAttribute("aria-invalid")).toBe("true");
    expect(await input.getAttribute("aria-describedby")).toBe(
      "radio-hint radio-error",
    );
  }
}

async function expectEachRadioValidAndDescribedByHintOnly(page) {
  expect(await page.locator("input").count()).toBe(4);
  for (const input of await page.locator("input").all()) {
    expect(await input.getAttribute("aria-invalid")).toBeNull();
    expect(await input.getAttribute("aria-describedby")).toBe("radio-hint");
  }
}

describe("consumer validation example", () => {
  test("[RB-E01] Required selection has visible instructions and a programmatic hint", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    const hint = page.locator("#radio-hint");
    expect(await hint.isVisible()).toBe(true);
    expect(await hint.innerText()).toBe(
      "Choose one historical figure before continuing.",
    );
    expect(await page.locator("input:checked").count()).toBe(0);
    await expectEachRadioRequiredAndDescribedByHint(page);
    expect(
      await page
        .getByRole("group", {
          name: "Select one historical figure",
          exact: true,
        })
        .count(),
    ).toBe(1);
  });

  test("[RB-E02] Submitting without a selection identifies the error and how to fix it", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    await emptySubmit(page);
    expect(await page.locator("#radio-error").isVisible()).toBe(true);
    expect(await page.locator("#radio-error").innerText()).toBe(
      "Select one historical figure before continuing.",
    );
    await expectFocus(page, "historical-truth");
    await expectEachEnabledRadioInvalidAndDescribedByError(page);
    expect(await page.locator("input:checked").count()).toBe(0);
  });

  test("[RB-E03] Correcting the selection with Space clears the obsolete error and permits submission", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    await emptySubmit(page);
    expect(await page.locator("#radio-error").isVisible()).toBe(true);
    await page.keyboard.press("Space");
    expect(await page.locator("input:checked").count()).toBe(1);
    expect(await page.locator("#radio-error").isVisible()).toBe(false);
    await expectEachRadioValidAndDescribedByHintOnly(page);
    await page.keyboard.press("Tab");
    expect(await page.locator(":focus").innerText()).toBe("Continue");
    await page.keyboard.press("Space");
    expect(await page.locator("#radio-success").innerText()).toBe(
      "Selection accepted.",
    );
  });
});

describe("consumer purchase example", () => {
  test("[RB-E04] Review and correction precede explicit purchase confirmation", async ({
    page,
    openRadio,
  }) => {
    await openRadio("transaction");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Tab");
    expect(await page.locator(":focus").innerText()).toBe("Review purchase");
    await page.keyboard.press("Space");
    expect(await page.locator("#purchase-summary").innerText()).toBe(
      "Frederick Douglass. Total: $10.",
    );
    expect(await page.locator("#purchase-receipt").innerText()).toBe("");
    await page.keyboard.press("Tab");
    await expectFocus(page, "edit-purchase");
    await page.keyboard.press("Space");
    await page.keyboard.press("Shift+Tab");
    await expectFocus(page, "historical-douglass");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    expect(await page.locator("#purchase-summary").innerText()).toBe(
      "Booker T. Washington. Total: $10.",
    );
    expect(await page.locator("#purchase-receipt").innerText()).toBe("");
    await pressTimes(page, "Tab", 2);
    await expectFocus(page, "confirm-purchase");
    await page.keyboard.press("Space");
    expect(await page.locator("#purchase-receipt").innerText()).toBe(
      "Purchase confirmed. Booker T. Washington. Total: $10.",
    );
  });
});
