import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  chooseFiles,
  fileState,
  invalidTypeMessage,
  multiple,
  photo,
  report,
  selectFiles,
  specific,
} from "#components/usa-file-input/files.mjs";

describe("multiple variant", () => {
  test("[FI-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the previews", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  /**
   * Scenario: the input's screen-reader status is given the input's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[FI-M01-consumer] A duplicated status ID fails validation",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await page.evaluate(() => {
        const status = document.querySelector(".usa-file-input > .usa-sr-only");
        status.id = "file-input-multiple";
      });
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});

describe("specific variant", () => {
  test("[FI-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the type error", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await chooseFiles(page, specific, [photo]);
    await expect
      .poll(async () => (await fileState(page, specific)).error)
      .toBe(invalidTypeMessage);
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});

describe("consumer review example", () => {
  test("[FI-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("review");
    await selectFiles(page, multiple, [report, photo]);
    await page.getByRole("button", { name: "Review files" }).click();
    await expectFocus(page, "review-heading");
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});
