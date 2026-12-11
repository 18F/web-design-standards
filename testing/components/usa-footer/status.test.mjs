import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { isFocused, tabTo } from "#support/focus.mjs";
import { signupMessages } from "#components/usa-footer/fixture.mjs";
import { signupField } from "#components/usa-footer/footer.mjs";
import {
  expectStatusRegion,
  showSignupStatus,
  statusMessage,
  submitSignup,
  validEmail,
} from "#components/usa-footer/signup.mjs";

const statusText = (page) => page.locator(statusMessage).innerText();

/**
 * Breaks the status message of the consumer sign-up example with `defect`,
 * then expects the status region check to reject it with `failure`.
 */
async function breakStatus(page, openFooter, defect, failure) {
  await openFooter("signup");
  await expectStatusRegion(page);
  await page.locator(statusMessage).evaluate(defect);
  await expect(expectStatusRegion(page)).rejects.toThrow(failure);
}

describe("consumer sign-up example", () => {
  test("[FT-L01] Signing up puts the reply in the polite status without moving focus", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await expectStatusRegion(page);
    expect(await statusText(page), "Status text before sign-up").toBe("");
    await tabTo(page, signupField, { from: "#after-footer", key: "Shift+Tab" });
    await page.keyboard.type(validEmail);
    await page.keyboard.press("Enter");
    await expect
      .poll(() => statusText(page), { message: "Sign-up status text" })
      .toBe(signupMessages.thanks(validEmail));
    expect(
      await isFocused(page.locator(signupField)),
      "The sign-up field must keep focus",
    ).toBe(true);
    await expectStatusRegion(page);
  });

  test("[FT-L02] A later error clears the earlier reply from the status", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupStatus(page);
    await submitSignup(page, "");
    expect(await statusText(page), "Status text after the error").toBe("");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the consumer sign-up example with its status message broken, as
 * each control describes.
 * Expected: the status region check rejects the broken message.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the status message's role, then run the status region
   * check.
   * Expected: the check rejects the message that is no status region.
   */
  test("[FT-L01] A status message without its role fails the status region check", async ({
    page,
    openFooter,
  }) => {
    await breakStatus(
      page,
      openFooter,
      (element) => element.removeAttribute("role"),
      "Status message role",
    );
  });

  /**
   * Scenario: turn off the status message's live updates, then run the status
   * region check.
   * Expected: the check rejects the message that announces nothing.
   */
  test("[FT-L01] A status message with live updates off fails the status region check", async ({
    page,
    openFooter,
  }) => {
    await breakStatus(
      page,
      openFooter,
      (element) => element.setAttribute("aria-live", "off"),
      "Status message aria-live",
    );
  });

  /**
   * Scenario: hide the status message from assistive technology, then run the
   * status region check.
   * Expected: the check rejects the hidden message.
   */
  test("[FT-L01] A hidden status message fails the status region check", async ({
    page,
    openFooter,
  }) => {
    await breakStatus(
      page,
      openFooter,
      (element) => element.setAttribute("aria-hidden", "true"),
      "The status message must be rendered and exposed",
    );
  });
});
