import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  resizeFooter,
  sectionButtons,
} from "#components/usa-footer/footer.mjs";
import {
  showSignupError,
  showSignupStatus,
} from "#components/usa-footer/signup.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, then at 320px, where the big footer runs again with each section
 * opened in turn.
 * Expected: no violations in any layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await expectNoAxeViolations(page);
  await resizeFooter(page, narrowViewport);
  await expectNoAxeViolations(page);
  for (const button of await sectionButtons(page).all()) {
    await button.click();
    await expectNoAxeViolations(page);
  }
}

describe("default variant", () => {
  test("[FT-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("big variant", () => {
  test("[FT-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("slim variant", () => {
  test("[FT-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer sign-up example", () => {
  /**
   * Scenario: submit the empty sign-up form and run axe while the error is
   * shown, then submit a valid address and run it while the status message
   * shows the reply.
   * Expected: no violations in either state.
   * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
   */
  test("[FT-A01-consumer] Axe reports no violations with the error and then the status shown", async ({
    page,
    openFooter,
  }) => {
    await openFooter("signup");
    await showSignupError(page);
    await expectNoAxeViolations(page);
    await showSignupStatus(page);
    await expectNoAxeViolations(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: empty the alternative text of the first social icon, then run
   * the axe check.
   * Expected: axe reports the social link without a name.
   */
  test("[FT-A01] A social link without a name fails the axe check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page
      .locator(".usa-social-link__icon")
      .first()
      .evaluate((icon) => icon.setAttribute("alt", ""));
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });
});
