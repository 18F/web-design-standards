import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { expectedName, layouts, links } from "#components/usa-link/links.mjs";

/**
 * Scenario: read each link's accessibility tree.
 * Expected: every link has the link role, its href and a name made of any
 * hidden external label followed by its visible text, so the external icon
 * adds no text of its own and the label reaches assistive technology.
 * Source: https://www.w3.org/TR/html-aam-1.0/#el-a
 */
async function expectLinkRolesAndNames(page, variant) {
  const all = page.locator(links);
  const layout = layouts[variant];
  expect(await all.count(), "Links").toBe(layout.length);
  for (const [index, link] of layout.entries())
    expect(await all.nth(index).ariaSnapshot(), `Link ${index + 1} tree`).toBe(
      `- link "${expectedName(link)}":\n  - /url: ${link.href}`,
    );
}

describe("default variant", () => {
  test("[LK-S01] Each link exposes the link role and a name with any hidden external label first", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectLinkRolesAndNames(page, "default");
  });
});

describe("consumer visited example", () => {
  test("[LK-S01] Each link exposes the link role and a name with any hidden external label first", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await openLink("visited");
    await expectLinkRolesAndNames(page, "visited");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-S01] Each link exposes the link role and a name with any hidden external label first", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectLinkRolesAndNames(page, "long-labels");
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
   * Scenario: remove the external class from the same-tab external link,
   * then run the name check.
   * Expected: the check rejects that link's name, which lost its hidden
   * label.
   */
  test("[LK-S01] An external link without the external class fails the name check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.classList.remove("usa-link--external"));
    await expect(expectLinkRolesAndNames(page, "default")).rejects.toThrow(
      "Link 3 tree",
    );
  });

  /**
   * Scenario: give the new-tab link an aria-label that replaces its hidden
   * label, then run the name check.
   * Expected: the check rejects that link's name.
   */
  test("[LK-S01] A new-tab link renamed with aria-label fails the name check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) => link.setAttribute("aria-label", "external website"));
    await expect(expectLinkRolesAndNames(page, "default")).rejects.toThrow(
      "Link 4 tree",
    );
  });

  /**
   * Scenario: give the external icon on the alternate link generated text,
   * then run the name check.
   * Expected: the check rejects the name, which now includes the icon's
   * text.
   */
  test("[LK-S01] An external icon that adds text fails the name check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content: '.usa-link--alt::after { content: "launch" !important; }',
    });
    await expect(expectLinkRolesAndNames(page, "default")).rejects.toThrow(
      "Link 6 tree",
    );
  });
});
