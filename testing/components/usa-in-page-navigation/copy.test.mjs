import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { titleHeading } from "#components/usa-in-page-navigation/navigation.mjs";

/**
 * Scenario: read the title heading and the navigation landmark's name, which
 * come from the aside's data-title-text or, when a story sets none, the
 * script's default.
 * Expected: the visible title and the landmark name both read "On this
 * page", so they say the links lead to parts of this page.
 */
async function expectTitleDescribesNavigation(page) {
  expect(normalizeSpace(await titleHeading(page).innerText())).toBe(
    "On this page",
  );
  expect(
    await accessibleNode(page.locator(".usa-in-page-nav__nav")),
  ).toMatchObject({ role: "navigation", name: "On this page" });
}

describe("default variant", () => {
  test(
    "[IP-C01] The title and landmark name describe links to this page",
    { tags: ["reviewed-copy"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation();
      await expectTitleDescribesNavigation(page);
    },
  );
});

describe("custom header selector variant", () => {
  test(
    "[IP-C01] The title and landmark name describe links to this page",
    { tags: ["reviewed-copy"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation("custom-header-selector");
      await expectTitleDescribesNavigation(page);
    },
  );
});

describe("nested headers variant", () => {
  test(
    "[IP-C01] The title and landmark name describe links to this page",
    { tags: ["reviewed-copy"] },
    async ({ page, openInPageNavigation }) => {
      await openInPageNavigation("nested-headers");
      await expectTitleDescribesNavigation(page);
    },
  );
});
