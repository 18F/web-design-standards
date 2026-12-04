import { describe } from "vitest";
import { test, expect } from "#components/usa-side-navigation/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  currentLinks,
  landmarkNames,
  layouts,
} from "#components/usa-side-navigation/sidenav.mjs";

// The accessibility tree the layout implies: each link in a list item, and
// the links of a deeper level in a list inside their parent's item.
function expectedTree(variant) {
  const lines = [`- navigation "${landmarkNames[variant]}":`, "  - list:"];
  let previous = 1;
  for (const { label, level } of layouts[variant]) {
    const indent = "  ".repeat(level * 2);
    if (level > previous) lines.push(`${"  ".repeat(level * 2 - 1)}- list:`);
    lines.push(
      `${indent}- listitem:`,
      `${indent}  - link "${label}":`,
      `${indent}    - /url: javascript:void(0);`,
    );
    previous = level;
  }
  return lines.join("\n");
}

/**
 * Scenario: read the accessibility tree of the side navigation.
 * Expected: one navigation landmark with the story's name holds a list of
 * links, and each nested level is a list inside the item of its parent link,
 * so the hierarchy the indents show is exposed.
 * Source: https://www.w3.org/WAI/tutorials/menus/structure/
 */
async function expectNestedListTree(page, variant) {
  expect(
    await page.locator("nav").ariaSnapshot(),
    "The side navigation tree",
  ).toBe(expectedTree(variant));
}

/**
 * Scenario: find every link the side navigation styles as current
 * (.usa-current).
 * Expected: each also carries aria-current, so the current page is not
 * conveyed by styling alone.
 * Source: https://www.w3.org/TR/wai-aria-1.2/#aria-current
 */
async function expectCurrentLinksExposed(page, variant) {
  const current = page.locator(currentLinks);
  expect(await current.count(), "Links styled as current").toBe(
    layouts[variant].filter((link) => link.current).length,
  );
  for (const link of await current.all())
    expect(
      (await link.getAttribute("aria-current")) ?? "no aria-current",
      `"${normalizeSpace(await link.textContent())}" is styled as current`,
    ).toMatch(/^(page|location|true)$/);
}

describe("default variant", () => {
  test("[SN-S01] The navigation landmark holds the links as a list", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("default");
    await expectNestedListTree(page, "default");
  });

  /**
   * Scenario: in the default side navigation, find each link styled as
   * current with .usa-current: "Current page".
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which page is current.
   */
  test(
    "[SN-S02] The current page is exposed with aria-current",
    { tags: ["SN-CURRENT-STATE-MISSING"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("default");
      await expectCurrentLinksExposed(page, "default");
    },
  );
});

describe("one-level variant", () => {
  test("[SN-S01] The navigation landmark holds the links as a list", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("one-level");
    await expectNestedListTree(page, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-S01] The navigation landmark holds each level as a list in its parent item", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("two-levels");
    await expectNestedListTree(page, "two-levels");
  });

  /**
   * Scenario: in the two-level side navigation, find each link styled as
   * current with .usa-current: the current parent and the current child.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which page is current and which section holds it.
   */
  test(
    "[SN-S02] The current page and its parent are exposed with aria-current",
    { tags: ["SN-CURRENT-STATE-MISSING"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("two-levels");
      await expectCurrentLinksExposed(page, "two-levels");
    },
  );
});

describe("three-levels variant", () => {
  test("[SN-S01] The navigation landmark holds each level as a list in its parent item", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await expectNestedListTree(page, "three-levels");
  });

  /**
   * Scenario: in the three-level side navigation, find each link styled as
   * current with .usa-current: the current parent and the current
   * grandchild.
   * Expected: each also carries aria-current of page, location or true, so a
   * screen reader is told which page is current and which section holds it.
   */
  test(
    "[SN-S02] The current page and its parent are exposed with aria-current",
    { tags: ["SN-CURRENT-STATE-MISSING"] },
    async ({ page, openSideNavigation }) => {
      await openSideNavigation("three-levels");
      await expectCurrentLinksExposed(page, "three-levels");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: give the grandchild list role="none", flattening it out of the
   * tree, then run the tree check.
   * Expected: the check rejects the tree, which no longer shows the third
   * level as a list.
   */
  test("[SN-S01] A grandchild list without its list role fails the tree check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    await page
      .locator(".usa-sidenav__sublist .usa-sidenav__sublist")
      .evaluate((list) => list.setAttribute("role", "none"));
    await expect(expectNestedListTree(page, "three-levels")).rejects.toThrow(
      "The side navigation tree",
    );
  });

  /**
   * Scenario: mark the current parent with aria-current="page" and the
   * current grandchild with aria-current="false", then run the current state
   * check.
   * Expected: the check accepts the parent and rejects the grandchild.
   */
  test("[SN-S02] A current link with aria-current false fails the current state check", async ({
    page,
    openSideNavigation,
  }) => {
    await openSideNavigation("three-levels");
    const [parent, grandchild] = await page.locator(currentLinks).all();
    await parent.evaluate((link) => link.setAttribute("aria-current", "page"));
    await grandchild.evaluate((link) =>
      link.setAttribute("aria-current", "false"),
    );
    await expect(
      expectCurrentLinksExposed(page, "three-levels"),
    ).rejects.toThrow('"Grandchild link" is styled as current');
  });
});
