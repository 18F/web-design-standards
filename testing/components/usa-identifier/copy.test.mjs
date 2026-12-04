import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  disclaimerText,
  links,
  linksOf,
  sectionNames,
  wording,
} from "#components/usa-identifier/identifier.mjs";

/**
 * Scenario: read the names of the identifier's regions and navigation
 * landmark, each link's name, the disclaimer and the USA.gov text in the
 * story's literal copy.
 * Expected: the masthead, identity and USA.gov regions and the required
 * links landmark carry the language's words for their purpose, followed
 * only by the commas each story appends to keep the names apart; each logo
 * link names its agency's logo; each text link is named by its visible
 * label, which names an agency, the page it leads to or USA.gov; and the
 * disclaimer and USA.gov text read as the language's sentences.
 */
async function expectNamesDescribePurpose(page, variant) {
  const words = wording(variant);
  const names = sectionNames(variant);
  for (const [part, role, label] of [
    ["masthead", "region", "Masthead regions"],
    ["identity", "region", "Identity regions"],
    ["requiredLinks", "navigation", "Required links navigation landmarks"],
    ["usagov", "region", "USA.gov regions"],
  ])
    expect(
      await page.getByRole(role, { name: names[part], exact: true }).count(),
      `${label} named "${names[part]}"`,
    ).toBe(1);
  const expected = linksOf(variant);
  const found = await page.locator(links).evaluateAll((elements) =>
    elements.map((link) => ({
      text: link.textContent,
      alt: link.querySelector("img")?.getAttribute("alt") ?? null,
      ariaLabel: link.getAttribute("aria-label"),
    })),
  );
  expect(
    found.map(({ text, alt }) => alt ?? normalizeSpace(text)),
    "Link names",
  ).toEqual(expected.map(({ label }) => label));
  for (const [index, { label }] of expected.entries())
    expect(
      found[index].ariaLabel,
      `The link "${label}" must be named by its content`,
    ).toBeNull();
  expect(
    normalizeSpace(
      await page.locator(".usa-identifier__identity-disclaimer").textContent(),
    ),
    "The disclaimer",
  ).toBe(disclaimerText(variant));
  expect(
    normalizeSpace(
      await page.locator(".usa-identifier__usagov-description").textContent(),
    ),
    "The USA.gov text",
  ).toBe(words.usagovText);
}

describe("default variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default");
      await expectNamesDescribePurpose(page, "default");
    },
  );
});

describe("default-spanish variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default-spanish");
      await expectNamesDescribePurpose(page, "default-spanish");
    },
  );
});

describe("multiple-logos variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos");
      await expectNamesDescribePurpose(page, "multiple-logos");
    },
  );
});

describe("multiple-logos-spanish variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos-spanish");
      await expectNamesDescribePurpose(page, "multiple-logos-spanish");
    },
  );
});

describe("no-logos variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos");
      await expectNamesDescribePurpose(page, "no-logos");
    },
  );
});

describe("no-logos-spanish variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos-spanish");
      await expectNamesDescribePurpose(page, "no-logos-spanish");
    },
  );
});

describe("taxpayer-disclaimer variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer");
      await expectNamesDescribePurpose(page, "taxpayer-disclaimer");
    },
  );
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test(
    "[ID-C01] The region, navigation and link names describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer-spanish");
      await expectNamesDescribePurpose(page, "taxpayer-disclaimer-spanish");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control", "reviewed-copy"] }, () => {
  /**
   * Scenario: rename the required links landmark "Links", which no longer
   * says which links it holds, then run the copy check.
   * Expected: the check rejects the landmark name.
   */
  test("[ID-C01] A vague landmark name fails the copy check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator("nav.usa-identifier__section--required-links")
      .evaluate((nav) => nav.setAttribute("aria-label", "Links"));
    await expect(expectNamesDescribePurpose(page, "default")).rejects.toThrow(
      'Required links navigation landmarks named "Important links,"',
    );
  });

  /**
   * Scenario: give the privacy policy link an aria-label of "Click here",
   * which hides its visible label, then run the copy check.
   * Expected: the check rejects that link, which is no longer named by its
   * label.
   */
  test("[ID-C01] A link renamed with aria-label fails the copy check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(links)
      .nth(8)
      .evaluate((link) => link.setAttribute("aria-label", "Click here"));
    await expect(expectNamesDescribePurpose(page, "default")).rejects.toThrow(
      'The link "Privacy policy" must be named by its content',
    );
  });
});
