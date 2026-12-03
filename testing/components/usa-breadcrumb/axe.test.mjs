import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { links } from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, where the whole trail shows, then again at 320px, where only the
 * parent link shows.
 * Expected: no violations in either layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await expectNoAxeViolations(page);
  await page.setViewportSize(narrowViewport);
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[BC-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("truncate variant", () => {
  test("[BC-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("metadata integration", () => {
  test("[BC-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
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
   * Scenario: empty the "Federal Contracting" link, then run the axe check.
   * Expected: axe reports the link without a name.
   */
  test("[BC-A01] A link without text fails the axe check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });
});
