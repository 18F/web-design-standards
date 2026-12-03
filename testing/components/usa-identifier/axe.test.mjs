import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { logoLinks } from "#components/usa-identifier/identifier.mjs";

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
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("default-spanish variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("multiple-logos variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("no-logos variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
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
   * Scenario: remove the alt text of the second logo image, the only
   * content of its link, then run the axe check.
   * Expected: axe reports the image without alt text.
   */
  test("[ID-A01] A logo image without alt text fails the axe check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page
      .locator(`${logoLinks} img`)
      .nth(1)
      .evaluate((image) => image.removeAttribute("alt"));
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /image-alt/,
    );
  });
});
