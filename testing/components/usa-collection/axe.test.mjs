import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { links } from "#components/usa-collection/collection.mjs";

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
  test("[CL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("fancy-date variant", () => {
  test("[CL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("media variant", () => {
  test("[CL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("only-headers variant", () => {
  test("[CL-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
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
   * Scenario: empty the text of the second title link, then run the axe
   * check.
   * Expected: axe reports the link without a name.
   */
  test("[CL-A01] A title link without text fails the axe check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.replaceChildren());
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /link-name/,
    );
  });

  /**
   * Scenario: remove the alt attribute from the first picture, then run the
   * axe check.
   * Expected: axe reports the image without a text alternative.
   */
  test("[CL-A01] A picture without alt text fails the axe check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await page
      .locator(".usa-collection__img")
      .first()
      .evaluate((image) => image.removeAttribute("alt"));
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /image-alt/,
    );
  });
});
