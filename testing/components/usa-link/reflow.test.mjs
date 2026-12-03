import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { viewports } from "#components/usa-link/links.mjs";
import { expectLinksFit } from "#components/usa-link/assertions.mjs";

/**
 * Scenario: at 320px, check every link.
 * Expected: each stays inside the viewport with its text unclipped and its
 * icon beside its last word. No default link wraps there; the long labels
 * wrap inside their sentences.
 */
async function expectLinksReflow(page, variant) {
  await page.setViewportSize(narrowViewport);
  await expectLinksFit(page, variant);
}

/**
 * Scenario: apply the WCAG line, letter, word and paragraph spacing to the
 * page, then check every link at 1280px and at 320px.
 * Expected: link text stays inside its link and the viewport without
 * clipping or overlap, with each icon beside its last word, in both layouts.
 */
async function expectTextSpacingKeepsLinksReadable(page, variant) {
  await page.addStyleTag({ content: textSpacingCss() });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expectLinksFit(page, variant);
  }
}

describe("default variant", () => {
  test("[LK-R01] Links fit inside the viewport at 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectLinksReflow(page, "default");
  });

  test("[LK-R02] Text spacing keeps every link readable at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectTextSpacingKeepsLinksReadable(page, "default");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-R01] Links fit inside the viewport at 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectLinksReflow(page, "long-labels");
  });

  test("[LK-R02] Text spacing keeps every link readable at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectTextSpacingKeepsLinksReadable(page, "long-labels");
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
   * Scenario: keep the long links on one line, then run the reflow check.
   * Expected: the check rejects link text outside the viewport.
   */
  test("[LK-R01] A link that cannot wrap fails the reflow check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content: "#link-example a { white-space: nowrap !important; }",
    });
    await expect(expectLinksReflow(page, "long-labels")).rejects.toThrow(
      "outside the viewport",
    );
  });

  /**
   * Scenario: put each external icon on a line of its own, then run the
   * reflow check.
   * Expected: the check rejects the first external link, whose icon leaves
   * its last word.
   */
  test("[LK-R01] An icon on a line of its own fails the reflow check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: ".usa-link--external::after { display: block !important; }",
    });
    await expect(expectLinksReflow(page, "default")).rejects.toThrow(
      'The icon of link 3, "external website", must stay on the line of its last word',
    );
  });

  /**
   * Scenario: fix the links at their unspaced height with hidden overflow,
   * then run the text spacing check.
   * Expected: the check rejects text the links clip.
   */
  test("[LK-R02] A link of fixed height fails the text spacing check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content:
        "#link-example a { display: inline-block !important; height: 20px !important; overflow: hidden !important; }",
    });
    await expect(
      expectTextSpacingKeepsLinksReadable(page, "long-labels"),
    ).rejects.toThrow("Text is clipped by A");
  });
});
