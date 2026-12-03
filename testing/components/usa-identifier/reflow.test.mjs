import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  tabletViewport,
  wideViewport,
} from "#components/usa-identifier/assertions.mjs";
import {
  expectPartsFit,
  lengthenLinks,
} from "#components/usa-identifier/fit.mjs";
import { linksOf } from "#components/usa-identifier/identifier.mjs";

const logoCount = (variant) =>
  linksOf(variant).filter(({ kind }) => kind === "logo").length;

/**
 * Scenario: at 320px, lengthen every text link label, the disclaimer's
 * agency names included, to several lines.
 * Expected: the logos, the domain, the disclaimer, every required link and
 * the USA.gov text and link wrap inside the viewport without clipping or
 * overlap, and nothing scrolls horizontally.
 */
async function expectLongLinksReflow(page, variant) {
  await page.setViewportSize(narrowViewport);
  await lengthenLinks(page);
  await expectPartsFit(page, logoCount(variant));
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * identifier, then check it at 1280px, at 640px and, with long labels, at
 * 320px, the widths where the required links take four, two and one
 * columns.
 * Expected: every text block keeps its text inside it without clipping or
 * overlap in each layout. Each failure starts with its viewport width.
 */
async function expectTextSpacingKeepsTextReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss(".usa-identifier") });
  for (const [viewport, longLabels] of [
    [wideViewport, false],
    [tabletViewport, false],
    [narrowViewport, true],
  ]) {
    await page.setViewportSize(viewport);
    try {
      if (longLabels) await lengthenLinks(page);
      await expectPartsFit(page, logoCount(variant));
    } catch (error) {
      error.message = `${viewport.width}px: ${error.message}`;
      throw error;
    }
  }
}

describe("default variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectLongLinksReflow(page, "default");
  });

  test("[ID-R02] Text spacing keeps every part readable at 1280px, 640px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectTextSpacingKeepsTextReadable(page, "default");
  });
});

describe("default-spanish variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectLongLinksReflow(page, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectLongLinksReflow(page, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectLongLinksReflow(page, "multiple-logos-spanish");
  });

  test("[ID-R02] Text spacing keeps every part readable at 1280px, 640px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectTextSpacingKeepsTextReadable(page, "multiple-logos-spanish");
  });
});

describe("no-logos variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectLongLinksReflow(page, "no-logos");
  });

  test("[ID-R02] Text spacing keeps every part readable at 1280px, 640px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectTextSpacingKeepsTextReadable(page, "no-logos");
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectLongLinksReflow(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectLongLinksReflow(page, "taxpayer-disclaimer");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectLongLinksReflow(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-R02] Text spacing keeps every part readable at 1280px, 640px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectTextSpacingKeepsTextReadable(
      page,
      "taxpayer-disclaimer-spanish",
    );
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
   * Scenario: keep the required links on one line, then run the reflow
   * check.
   * Expected: the check rejects link text outside the viewport.
   */
  test("[ID-R01] A required link that cannot wrap fails the reflow check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link { white-space: nowrap !important; }",
    });
    await expect(expectLongLinksReflow(page, "default")).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: fix the required links at one line's height with hidden
   * overflow, then run the text spacing check.
   * Expected: the check rejects the link text that the spaced lines push
   * past the fixed height at 1280px.
   */
  test("[ID-R02] A required link of fixed height fails the text spacing check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link { height: 22px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsTextReadable(page, "default"),
    ).rejects.toThrow(/^1280px: .*Text is clipped by A/s);
  });
});
