import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  jumpWithEnter,
  linkLabels,
  navLinks,
} from "#components/usa-in-page-navigation/navigation.mjs";

// Axe reads the page only once the script has built every link.
async function expectBuiltWithoutViolations(page, variant) {
  expect(await navLinks(page).count(), "Navigation links").toBe(
    linkLabels[variant].length,
  );
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectBuiltWithoutViolations(page, "default");
  });

  test("[IP-A01] Axe reports no violations after Enter jumps to a section", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    const { section } = await jumpWithEnter(page, 3);
    expect(
      await isFocused(section),
      "The section heading must have focus",
    ).toBe(true);
    await expectNoAxeViolations(page);
  });
});

describe("custom content selector variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-content-selector");
    await expectBuiltWithoutViolations(page, "custom-content-selector");
  });
});

describe("custom header selector variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectBuiltWithoutViolations(page, "custom-header-selector");
  });
});

describe("hidden headers variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("hidden-headers");
    await expectBuiltWithoutViolations(page, "hidden-headers");
  });
});

describe("minimum headers variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("minimum-headers");
    await expectBuiltWithoutViolations(page, "minimum-headers");
  });
});

describe("nested headers variant", () => {
  test("[IP-A01] Axe reports no violations once the navigation is built", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("nested-headers");
    await expectBuiltWithoutViolations(page, "nested-headers");
  });
});

describe("below minimum configuration", () => {
  test("[IP-A01] Axe reports no violations when too few headings leave the navigation empty", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("below-minimum");
    expect(await navLinks(page).count(), "Navigation links").toBe(0);
    await expectNoAxeViolations(page);
  });
});
