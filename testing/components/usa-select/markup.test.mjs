import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import { selectId, selectLocator } from "#components/usa-select/select.mjs";

/** Chooses Option B and opens the review step. */
async function reviewOptionB(page) {
  await selectLocator(page).selectOption({ index: 2 });
  await page
    .getByRole("button", { name: "Review request", exact: true })
    .click();
  expect(await page.locator("#request-summary").innerText()).toBe(
    "Choice: Option B.",
  );
}

describe("consumer review example", () => {
  test("[SL-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openSelect,
  }) => {
    await openSelect("review");
    await reviewOptionB(page);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  /**
   * Scenario: during review, the summary is given the select's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[SL-M01-consumer] A duplicated select ID during review fails validation",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect("review");
      await reviewOptionB(page);
      await page.locator("#request-summary").evaluate((element, id) => {
        element.id = id;
      }, selectId);
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});
