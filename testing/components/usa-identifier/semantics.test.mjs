import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import {
  expectedTree,
  identifier,
  linksOf,
  logoLinks,
  withoutUrls,
} from "#components/usa-identifier/identifier.mjs";

/**
 * Scenario: read the accessibility tree of the identifier, leaving out the
 * stories' placeholder link URLs.
 * Expected: a named masthead region holds each logo link and a named
 * identity region with the domain and the disclaimer, a named navigation
 * landmark holds the required links as a list, and a named region holds the
 * USA.gov text and link, so each part and its links are exposed.
 * Source: https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/
 */
async function expectIdentifierTree(page, variant) {
  expect(
    withoutUrls(await page.locator(identifier).ariaSnapshot()),
    "The identifier tree",
  ).toBe(expectedTree(variant));
}

/**
 * Scenario: read each logo link's content and its subtree in the
 * accessibility tree.
 * Expected: the link holds one image and no text, the image's alt text names
 * the agency the logo stands for, and the link and image both take that
 * name, so the link is named by its image.
 * Source: https://www.w3.org/WAI/tutorials/images/functional/
 */
async function expectLogosNamedByImages(page, variant) {
  const logos = linksOf(variant).filter(({ kind }) => kind === "logo");
  const found = page.locator(logoLinks);
  expect(await found.count(), "Logo links").toBe(logos.length);
  for (const [index, { label }] of logos.entries()) {
    const link = found.nth(index);
    expect(
      await link.evaluate((element) => ({
        children: [...element.children].map((child) => child.localName),
        text: element.textContent.trim(),
        alt: element.querySelector("img")?.getAttribute("alt") ?? null,
      })),
      `Logo link ${index + 1} content`,
    ).toEqual({ children: ["img"], text: "", alt: label });
    expect(
      withoutUrls(await link.ariaSnapshot()),
      `Logo link ${index + 1} tree`,
    ).toBe(`- link "${label}":\n  - img "${label}"`);
  }
}

describe("default variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectIdentifierTree(page, "default");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectLogosNamedByImages(page, "default");
  });
});

describe("default-spanish variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectIdentifierTree(page, "default-spanish");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectLogosNamedByImages(page, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectIdentifierTree(page, "multiple-logos");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectLogosNamedByImages(page, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectIdentifierTree(page, "multiple-logos-spanish");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectLogosNamedByImages(page, "multiple-logos-spanish");
  });
});

describe("no-logos variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectIdentifierTree(page, "no-logos");
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectIdentifierTree(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectIdentifierTree(page, "taxpayer-disclaimer");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectLogosNamedByImages(page, "taxpayer-disclaimer");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-S01] The regions, landmark and list expose every part and link", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectIdentifierTree(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-S02] Each logo link is named by its image, which names its agency", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectLogosNamedByImages(page, "taxpayer-disclaimer-spanish");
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
   * Scenario: give the required links list role="none", flattening it out
   * of the tree, then run the tree check.
   * Expected: the check rejects the tree, which no longer shows the required
   * links as a list.
   */
  test("[ID-S01] A required links list without its list role fails the tree check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(".usa-identifier__required-links-list")
      .evaluate((list) => list.setAttribute("role", "none"));
    await expect(expectIdentifierTree(page, "default")).rejects.toThrow(
      "The identifier tree",
    );
  });

  /**
   * Scenario: remove the identity section's aria-label, so it is no longer
   * a named region, then run the tree check.
   * Expected: the check rejects the tree, which no longer shows the agency
   * description region.
   */
  test("[ID-S01] An unnamed identity section fails the tree check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page
      .locator(".usa-identifier__identity")
      .evaluate((section) => section.removeAttribute("aria-label"));
    await expect(expectIdentifierTree(page, "multiple-logos")).rejects.toThrow(
      "The identifier tree",
    );
  });

  /**
   * Scenario: give the second logo image an empty alt, which makes it
   * decorative and leaves its link unnamed, then run the logo name check.
   * Expected: the check accepts the first logo and rejects the second.
   */
  test("[ID-S02] A logo image with empty alt text fails the logo name check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page
      .locator(`${logoLinks} img`)
      .nth(1)
      .evaluate((image) => image.setAttribute("alt", ""));
    await expect(
      expectLogosNamedByImages(page, "multiple-logos"),
    ).rejects.toThrow("Logo link 2 content");
  });

  /**
   * Scenario: add visible text beside the first logo image, so the link's
   * name no longer comes from the image alone, then run the logo name check.
   * Expected: the check rejects the first logo link.
   */
  test("[ID-S02] A logo link with extra text fails the logo name check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(logoLinks)
      .first()
      .evaluate((link) => link.append(" Home"));
    await expect(expectLogosNamedByImages(page, "default")).rejects.toThrow(
      "Logo link 1 content",
    );
  });
});
