import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectLinksFit,
  lengthenLinks,
} from "#components/usa-side-navigation/fit.mjs";
import { layouts } from "#components/usa-side-navigation/sidenav.mjs";

/**
 * Scenario: at 320px, lengthen every label to several lines.
 * Expected: every link, nested ones included, wraps inside the viewport
 * without clipping or overlap, and nothing scrolls horizontally.
 */
async function expectLongLinksReflow(page, variant) {
  await page.setViewportSize(narrowViewport);
  await lengthenLinks(page);
  await expectLinksFit(page, layouts[variant].length);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check the links at 1280px and, with long labels, at 320px.
 * Expected: link text stays inside its link without clipping or overlap in
 * both layouts.
 */
async function expectTextSpacingKeepsLinksReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectLinksFit(page, layouts[variant].length);
  await expectLongLinksReflow(page, variant);
}

describe("default variant", () => {
  test("[SN-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectLongLinksReflow(page, "default");
  });

  test("[SN-R02] Text spacing keeps every link readable at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectTextSpacingKeepsLinksReadable(page, "default");
  });
});

describe("one-level variant", () => {
  test("[SN-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectLongLinksReflow(page, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectLongLinksReflow(page, "two-levels");
  });

  test("[SN-R02] Text spacing keeps every link readable at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectTextSpacingKeepsLinksReadable(page, "two-levels");
  });
});

describe("three-levels variant", () => {
  test("[SN-R01] Long labels wrap inside the viewport at 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectLongLinksReflow(page, "three-levels");
  });

  test("[SN-R02] Text spacing keeps every link readable at 1280px and 320px", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectTextSpacingKeepsLinksReadable(page, "three-levels");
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
   * Scenario: keep the grandchild links on one line, then run the reflow
   * check.
   * Expected: the check rejects link text outside the viewport.
   */
  test("[SN-R01] A link that cannot wrap fails the reflow check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page.addStyleTag({
      content:
        ".usa-sidenav__sublist .usa-sidenav__sublist a { white-space: nowrap !important; }",
    });
    await expect(expectLongLinksReflow(page, "three-levels")).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: fix the child links at their unspaced height with hidden
   * overflow, then run the text spacing check.
   * Expected: the check rejects text the child links clip.
   */
  test("[SN-R02] A link of fixed height fails the text spacing check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await page.addStyleTag({
      content:
        ".usa-sidenav__sublist a { height: 32px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsLinksReadable(page, "two-levels"),
    ).rejects.toThrow("Text is clipped by A");
  });
});
