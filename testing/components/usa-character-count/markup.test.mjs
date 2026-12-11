import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  input,
  text,
  textarea,
  typeCount,
} from "#components/usa-character-count/count.mjs";

/** Opens the review step for a message under the limit, using the keyboard. */
async function reviewMessage(page, length) {
  await typeCount(page, textarea, length);
  await page.keyboard.press("Tab");
  expect(await page.locator(":focus").innerText()).toBe("Review message");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#message-summary").innerText()).toBe(text(length));
}

describe("default variant", () => {
  test("[CC-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the count status", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await typeCount(page, input, input.limit + 1);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  /**
   * Scenario: the input's screen-reader status is given the input's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[CC-M01-consumer] A duplicated count status ID fails validation",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.evaluate(() => {
        const status = document.querySelector(
          ".usa-character-count__sr-status",
        );
        status.id = "with-hint-input";
      });
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});

describe("consumer review example", () => {
  test("[CC-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount("review");
    await reviewMessage(page, 3);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});
