import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  currentItem,
  landmarkNames,
  links,
  trails,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * Scenario: read the navigation landmark, each link and the current page in
 * the example's literal copy.
 * Expected: one navigation landmark is named "Breadcrumbs", followed only by
 * the commas each story appends to keep the names apart; the links name the
 * pages above the current one, from Home down, each by its visible label;
 * and the last item names the current page.
 */
async function expectLabelsDescribeTrail(page, variant) {
  const name = landmarkNames[variant];
  expect(name.replace(/,+$/, ""), "The landmark name").toBe("Breadcrumbs");
  expect(
    await page.getByRole("navigation", { name, exact: true }).count(),
    `Navigation landmarks named "${name}"`,
  ).toBe(1);
  const labels = await page
    .locator(links)
    .evaluateAll((elements) => elements.map((link) => link.textContent));
  expect(labels.map(normalizeSpace), "Link labels").toEqual(
    trails[variant].links,
  );
  for (const label of trails[variant].links)
    expect(
      await page.getByRole("link", { name: label, exact: true }).count(),
      `The link "${label}" must be named by its label`,
    ).toBe(1);
  expect(
    normalizeSpace(await page.locator(currentItem).textContent()),
    "The current page",
  ).toBe(trails[variant].current);
}

describe("default variant", () => {
  test(
    "[BC-C01] The navigation, link and current page labels describe the trail",
    { tags: ["reviewed-copy"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("default");
      await expectLabelsDescribeTrail(page, "default");
    },
  );
});

describe("truncate variant", () => {
  test(
    "[BC-C01] The navigation, link and current page labels describe the trail",
    { tags: ["reviewed-copy"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("truncate");
      await expectLabelsDescribeTrail(page, "truncate");
    },
  );
});

describe("metadata integration", () => {
  test(
    "[BC-C01] The navigation, link and current page labels describe the trail",
    { tags: ["reviewed-copy"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("metadata");
      await expectLabelsDescribeTrail(page, "metadata");
    },
  );
});
