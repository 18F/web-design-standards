import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  landmarkNames,
  layouts,
  links,
} from "#components/usa-side-navigation/sidenav.mjs";

/**
 * Scenario: read the navigation landmark and each link in the story's
 * literal copy.
 * Expected: one navigation landmark is named "Side navigation", followed
 * only by the commas each story appends to keep the names apart, and every
 * link is named by its visible label.
 */
async function expectLabelsDescribePurpose(page, variant) {
  const name = landmarkNames[variant];
  expect(name.replace(/,+$/, ""), "The landmark name").toBe("Side navigation");
  expect(
    await page.getByRole("navigation", { name, exact: true }).count(),
    `Navigation landmarks named "${name}"`,
  ).toBe(1);
  const labels = await page
    .locator(links)
    .evaluateAll((elements) => elements.map((link) => link.textContent));
  expect(labels.map(normalizeSpace), "Link labels").toEqual(
    layouts[variant].map(({ label }) => label),
  );
  for (const [index, { label }] of layouts[variant].entries())
    expect(
      await page.locator(links).nth(index).getAttribute("aria-label"),
      `The link "${label}" must be named by its label`,
    ).toBeNull();
}

describe("default variant", () => {
  test(
    "[SN-C01] The navigation and link labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("default");
      await expectLabelsDescribePurpose(page, "default");
    },
  );
});

describe("one-level variant", () => {
  test(
    "[SN-C01] The navigation and link labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("one-level");
      await expectLabelsDescribePurpose(page, "one-level");
    },
  );
});

describe("two-levels variant", () => {
  test(
    "[SN-C01] The navigation and link labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("two-levels");
      await expectLabelsDescribePurpose(page, "two-levels");
    },
  );
});

describe("three-levels variant", () => {
  test(
    "[SN-C01] The navigation and link labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("three-levels");
      await expectLabelsDescribePurpose(page, "three-levels");
    },
  );
});
