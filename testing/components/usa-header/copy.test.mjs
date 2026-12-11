import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  menuButton,
  mobileViewport,
  navPanel,
} from "#components/usa-header/header.mjs";

/**
 * Scenario: inspect the navigation landmark, the menu button and the header
 * search in the story's literal copy.
 * Expected: the landmark is "Primary navigation", the menu button reads
 * "Menu", and the search field is labelled "Search" and sits directly beside
 * a rendered Search button that submits its search form.
 */
async function expectLabelsDescribePurpose(page) {
  expect(await navPanel(page).getAttribute("aria-label")).toBe(
    "Primary navigation",
  );
  const field = page.locator(".usa-search input[type=search]");
  expect(await field.count()).toBe(1);
  expect(await accessibleNode(field)).toMatchObject({
    role: "searchbox",
    name: "Search",
  });
  const label = page.locator(`label[for="${await field.getAttribute("id")}"]`);
  expect(normalizeSpace(await label.textContent())).toBe("Search");
  const submit = page.locator(".usa-search button[type=submit]");
  expect(
    await submit.evaluate(
      (button) => button.form === document.querySelector(".usa-search"),
    ),
  ).toBe(true);
  expect(
    await submit
      .locator("img")
      .evaluate((image) => image.complete && image.naturalWidth > 0),
    "The search icon must load",
  ).toBe(true);
  const fieldBox = await field.boundingBox();
  const submitBox = await submit.boundingBox();
  expect(
    Math.abs(submitBox.x - (fieldBox.x + fieldBox.width)),
    "The Search button sits directly after the field",
  ).toBeLessThanOrEqual(1);
  expect(Math.abs(submitBox.y - fieldBox.y)).toBeLessThanOrEqual(1);
  await page.setViewportSize(mobileViewport);
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  expect(normalizeSpace(await menuButton(page).textContent())).toBe("Menu");
}

describe("default variant", () => {
  test(
    "[HD-C01] Navigation, menu and search labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await expectLabelsDescribePurpose(page);
    },
  );
});

describe("megamenu variant", () => {
  test(
    "[HD-C01] Navigation, menu and search labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectLabelsDescribePurpose(page);
    },
  );
});

describe("extended variant", () => {
  test(
    "[HD-C01] Navigation, menu and search labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectLabelsDescribePurpose(page);
    },
  );
});

describe("extended megamenu variant", () => {
  test(
    "[HD-C01] Navigation, menu and search labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectLabelsDescribePurpose(page);
    },
  );
});
