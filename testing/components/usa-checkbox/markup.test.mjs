import { describe } from "vitest";
import { test } from "#components/usa-checkbox/browser.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  openPurchaseReview,
  showRequiredError,
} from "#components/usa-checkbox/example.mjs";

describe("consumer validation example", () => {
  test("[CB-M01-consumer] The page keeps valid structure and unique IDs while the error message is shown", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await showRequiredError(page);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});

describe("consumer purchase example", () => {
  test("[CB-M01-consumer] The page keeps valid structure and unique IDs during purchase review", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("transaction");
    await openPurchaseReview(page);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});
