import { describe } from "vitest";
import { test, expect } from "#components/usa-pagination/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the page at
 * 1280px, then again at 320px, where the arrows are hidden.
 * Expected: no violations in either layout.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInBothLayouts(page) {
  await expectNoAxeViolations(page);
  await page.setViewportSize(narrowViewport);
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("unbounded variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("buttons variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("spanish variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("spanish-unbounded variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("test variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("test-elements variant", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer status example", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("status");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("consumer spanish wrapper example", () => {
  test("[PG-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-wrapper");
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
   * Scenario: remove the aria-label and the text of page 11, then run the
   * axe check.
   * Expected: axe reports the link without a name.
   */
  test("[PG-A01] A page link without a name fails the axe check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await page
      .locator(".usa-pagination__button")
      .nth(3)
      .evaluate((link) => {
        link.removeAttribute("aria-label");
        link.textContent = "";
      });
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });
});
