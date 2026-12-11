import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  alerts,
  links,
  textBlocks,
} from "#components/usa-site-alert/site-alert.mjs";

/**
 * Scenario: read the region, its heading, each block of text and each link in
 * the story's literal copy.
 * Expected: one region is named "Site alert", followed only by the commas
 * each story appends to keep the names apart, the heading and message read as
 * the story wrote them, and every link is named by its visible label.
 */
async function expectShippedCopy(page, variant) {
  const { name, heading, blocks, links: labels } = alerts[variant];
  expect(name.replace(/,+$/, ""), "The region name").toBe("Site alert");
  expect(
    await page.getByRole("region", { name, exact: true }).count(),
    `Regions named "${name}"`,
  ).toBe(1);
  const headings = await page
    .locator(".usa-site-alert :is(h1, h2, h3, h4, h5, h6)")
    .allTextContents();
  expect(headings.map(normalizeSpace), "Headings").toEqual(
    heading ? [heading] : [],
  );
  const text = await page.locator(textBlocks).allTextContents();
  expect(text.map(normalizeSpace), "Message text").toEqual(blocks);
  const shown = await page.locator(links).allTextContents();
  expect(shown.map(normalizeSpace), "Link labels").toEqual(labels);
  for (const [index, label] of labels.entries())
    expect(
      await page.locator(links).nth(index).getAttribute("aria-label"),
      `The link "${label}" must be named by its label`,
    ).toBeNull();
}

describe("default variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("default");
      await expectShippedCopy(page, "default");
    },
  );
});

describe("info variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("info");
      await expectShippedCopy(page, "info");
    },
  );
});

describe("emergency variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency");
      await expectShippedCopy(page, "emergency");
    },
  );
});

describe("emergency-list variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-list");
      await expectShippedCopy(page, "emergency-list");
    },
  );
});

describe("emergency-no-header variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-no-header");
      await expectShippedCopy(page, "emergency-no-header");
    },
  );
});

describe("emergency-no-icon variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-no-icon");
      await expectShippedCopy(page, "emergency-no-icon");
    },
  );
});

describe("emergency-slim variant", () => {
  test(
    "[SA-C01] The region name, heading, message and link labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-slim");
      await expectShippedCopy(page, "emergency-slim");
    },
  );
});
