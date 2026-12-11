import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  resizeFooter,
  sectionButtons,
} from "#components/usa-footer/footer.mjs";
import {
  showSignupError,
  showSignupStatus,
} from "#components/usa-footer/signup.mjs";

/**
 * Scenario: at 320px, where the big footer script turns each section heading
 * into a button and gives each list an ID, open the first section and
 * validate the page; then validate it again at 1280px, where the script turns
 * the buttons back into headings.
 * Expected: the page keeps valid structure and unique IDs in both layouts.
 */
async function expectScriptedPageValid(page) {
  await resizeFooter(page, narrowViewport);
  await sectionButtons(page).first().click();
  await expectValidMarkup(await page.content(), "Scripted page at 320px");
  await resizeFooter(page, desktopContext.viewport);
  await expectValidMarkup(await page.content(), "Scripted page at 1280px");
}

describe("big variant", () => {
  test("[FT-M01-script] The page keeps valid structure and unique IDs after USWDS builds section buttons", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectScriptedPageValid(page);
  });
});

describe("consumer sign-up example", () => {
  test("[FT-M01-consumer] The page keeps valid structure and unique IDs with the error and then the status shown", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await expectValidMarkup(await page.content(), "Page with the error");
    await showSignupStatus(page);
    await expectValidMarkup(await page.content(), "Page with the status");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the big story with one detail broken, as each control describes.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px, give the second section's list the first one's ID,
   * as a script would if it reused one generated ID, then validate.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test("[FT-M01-script] A repeated list ID fails validation", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await resizeFooter(page, narrowViewport);
    const firstId = await sectionButtons(page)
      .first()
      .getAttribute("aria-controls");
    await page
      .locator(
        `#${await sectionButtons(page).nth(1).getAttribute("aria-controls")}`,
      )
      .evaluate((list, id) => {
        list.id = id;
      }, firstId);
    await expect(
      expectValidMarkup(await page.content(), "Scripted page at 320px"),
    ).rejects.toThrow(/no-dup-id/);
  });
});
