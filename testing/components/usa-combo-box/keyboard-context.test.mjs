import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  chooseByKeyboard,
  clear,
  enterCombo,
  expectCommitted,
  input,
} from "#components/usa-combo-box/assertions.mjs";
import {
  countFormSubmissions,
  expectNoContextChange,
  formSubmissions,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";

/**
 * Runs `interact` on the purchase form, then expects the URL, windows,
 * document focus and unsubmitted form to be unchanged.
 */
async function expectNoPurchaseContextChange(page, openComboBox, interact) {
  await observeWindowRequests(page);
  await openComboBox("transaction");
  await countFormSubmissions(page, { form: "#purchase-form" });
  await expectNoContextChange(page, async () => {
    await enterCombo(page);
    await interact();
  });
  expect(await formSubmissions(page)).toBe(0);
  expect(await page.locator("#purchase-review").isVisible()).toBe(false);
}

describe("consumer transaction example", () => {
  test("[CX-K07] Focus preserves page context", async ({
    page,
    openComboBox,
  }) => {
    await expectNoPurchaseContextChange(page, openComboBox, async () => {});
  });

  test("[CX-K07] Typing preserves page context", async ({
    page,
    openComboBox,
  }) => {
    await expectNoPurchaseContextChange(page, openComboBox, () =>
      page.keyboard.type("blackb"),
    );
  });

  test("[CX-K07] Choosing an option preserves page context", async ({
    page,
    openComboBox,
  }) => {
    await expectNoPurchaseContextChange(page, openComboBox, () =>
      chooseByKeyboard(page, "blackb"),
    );
  });

  test("[CX-K07] Clearing a value preserves page context", async ({
    page,
    openComboBox,
  }) => {
    await expectNoPurchaseContextChange(page, openComboBox, async () => {
      await chooseByKeyboard(page, "blackb");
      await page.keyboard.press("Tab");
      expect(await isFocused(clear(page))).toBe(true);
      await page.keyboard.press("Space");
      await expectCommitted(page, "", "");
    });
  });
});

/**
 * Scenario: a focus handler on the default combo box input opens a window and
 * closes it again, then Tab moves into the input.
 * Expected: the context check counts one window request.
 */
describe(
  "default variant with a window-opening focus handler",
  { tags: ["control"] },
  () => {
    test("[CX-K07] A window opened and closed on focus fails the context check", async ({
      page,
      openComboBox,
    }) => {
      await observeWindowRequests(page);
      await openComboBox("default");
      await openTransientWindowOn(input(page), "focus");
      await enterCombo(page);
      expect(await windowRequests(page)).toBe(1);
    });
  },
);

/**
 * Scenario: on the purchase form, type "blackb" into the combo box, then
 * submit the form from script.
 * Expected: the context check counts one form submission.
 */
describe(
  "consumer transaction example with a submitting handler",
  { tags: ["control"] },
  () => {
    test("[CX-K07] A form submission while typing fails the context check", async ({
      page,
      openComboBox,
    }) => {
      await openComboBox("transaction");
      await countFormSubmissions(page, { form: "#purchase-form" });
      await enterCombo(page);
      await page.keyboard.type("blackb");
      await page
        .locator("#purchase-form")
        .evaluate((form) => form.requestSubmit());
      expect(await formSubmissions(page)).toBe(1);
    });
  },
);
