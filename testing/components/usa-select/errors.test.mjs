import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  chosen,
  selectId,
  selectState,
  tabToSelect,
} from "#components/usa-select/select.mjs";

async function expectFocusedText(page, name) {
  expect(await page.locator(":focus").innerText()).toBe(name);
}

const recorded = (page) => page.evaluate(() => window.submissions);

/**
 * The consumer request form lets a person check and change a choice before
 * it is recorded. Review shows the option chosen with the keyboard, Change
 * request returns to the select with the choice kept, and only Confirm
 * request records the corrected choice.
 */
async function expectReviewBeforeConfirm(page) {
  await tabToSelect(page);
  await page.keyboard.press("o");
  expect(await selectState(page)).toEqual(await chosen(page, 1));
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Review request");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#request-summary").innerText()).toBe(
    "Choice: Option A.",
  );
  expect(await recorded(page)).toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Change request");
  await page.keyboard.press("Enter");
  await expectFocus(page, selectId);
  expect(await selectState(page)).toEqual(await chosen(page, 1));
  expect(await page.locator("#request-receipt").innerText()).toBe("");

  await page.keyboard.press("o");
  expect(await selectState(page)).toEqual(await chosen(page, 2));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#request-summary").innerText()).toBe(
    "Choice: Option B.",
  );
  expect(await recorded(page)).toEqual([]);

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Confirm request");
  await page.keyboard.press("Enter");
  expect(await recorded(page)).toEqual(["value2"]);
  expect(await page.locator("#request-receipt").innerText()).toBe(
    "Request confirmed. Choice: Option B.",
  );
}

describe("consumer review example", () => {
  /**
   * Keys: typing "o" again moves the choice to the next option starting with
   * it, Option B, in every engine on Linux and macOS.
   */
  test("[SL-E01] A choice made with the keyboard is reviewed, changed and recorded only on request", async ({
    page,
    openSelect,
  }) => {
    await openSelect("review");
    await expectReviewBeforeConfirm(page);
  });

  /**
   * Scenario: the request form also records the choice when it is submitted
   * for review.
   * Expected: the review check rejects the choice recorded before
   * confirmation.
   */
  test(
    "[SL-E01] A form that records the choice before review fails the review check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect("review");
      await page
        .locator("#request-form")
        .evaluate((form) =>
          form.addEventListener("submit", () =>
            window.submissions.push(form.querySelector("select").value),
          ),
        );
      await expect(expectReviewBeforeConfirm(page)).rejects.toThrow(
        /to deeply equal \[\]/,
      );
    },
  );
});
