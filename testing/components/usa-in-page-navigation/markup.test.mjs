import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  linkLabels,
  navLinks,
} from "#components/usa-in-page-navigation/navigation.mjs";

// The page as the script leaves it: the built navigation plus an anchor, with
// an ID made from the heading text, at the start of each listed heading.
async function expectBuiltPageValid(page, variant) {
  expect(await navLinks(page).count(), "Navigation links").toBe(
    linkLabels[variant].length,
  );
  await expectValidMarkup(await page.content(), "Scripted page");
}

describe("default variant", () => {
  test("[IP-M01-script] The page keeps valid structure and unique IDs after USWDS builds the navigation", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectBuiltPageValid(page, "default");
  });
});

describe("hidden headers variant", () => {
  test("[IP-M01-script] The page keeps unique IDs after USWDS builds anchors for repeated heading text", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectBuiltPageValid(page, "hidden-headers");
  });
});

describe("nested headers variant", () => {
  test("[IP-M01-script] The page keeps unique IDs after USWDS builds anchors for repeated heading text", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectBuiltPageValid(page, "nested-headers");
  });

  /**
   * Scenario: the second "Card heading" anchor is given the first one's ID,
   * as it would be if the script did not number repeated heading text.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[IP-M01-script] A repeated anchor ID fails validation",
    { tags: ["control"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation("nested-headers");
      await page.locator("#card-heading-2").evaluate((anchor) => {
        anchor.id = "card-heading";
      });
      await expect(
        expectBuiltPageValid(page, "nested-headers"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});
