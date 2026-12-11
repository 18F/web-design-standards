import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, then again at 320px.
 * Expected: no violations in either layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await expectNoAxeViolations(page);
  await page.setViewportSize(narrowViewport);
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[SN-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("one-level variant", () => {
  test("[SN-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("two-levels variant", () => {
  test("[SN-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("three-levels variant", () => {
  test("[SN-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectNoAxeViolationsInBothLayouts(page);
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
   * Scenario: empty the text of the second grandchild link, then run the axe
   * check.
   * Expected: axe reports the link without a name.
   */
  test("[SN-A01] A link without text fails the axe check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page
      .locator(".usa-sidenav a")
      .nth(5)
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });
});
