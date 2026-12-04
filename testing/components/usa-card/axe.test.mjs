import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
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
  test("[CD-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("flag variant", () => {
  test("[CD-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("flag");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("media variant", () => {
  test("[CD-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("media");
    await expectNoAxeViolationsInBothLayouts(page);
  });
});

describe("test variant", () => {
  test("[CD-A01] Axe reports no violations at 1280px and 320px", async ({
    page,
    openCard,
  }) => {
    await openCard("test");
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
   * Scenario: remove the alt attribute from the second card's image, then
   * run the axe check.
   * Expected: axe reports the image without a text alternative.
   */
  test("[CD-A01] An image without alt text fails the axe check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page
      .locator(".usa-card img")
      .first()
      .evaluate((image) => image.removeAttribute("alt"));
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /image-alt/,
    );
  });

  /**
   * Scenario: color the first card's heading light gray on its white card,
   * then run the axe check.
   * Expected: axe reports the heading's text contrast.
   */
  test("[CD-A01] A pale card heading fails the axe check", async ({
    page,
    openCard,
  }) => {
    await openCard("default");
    await page.addStyleTag({
      content:
        ".usa-card:first-child .usa-card__heading { color: rgb(200, 200, 200) !important; }",
    });
    await expect(expectNoAxeViolationsInBothLayouts(page)).rejects.toThrow(
      /color-contrast/,
    );
  });
});
