import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  fullViewport,
  items,
  landmarkNames,
  links,
  trails,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * The link targets each example gives: the stories leave every href empty
 * and the metadata template uses `javascript:void(0);`.
 */
const urls = {
  default: '""',
  truncate: '""',
  metadata: "javascript:void(0);",
};

// The accessibility tree the trail implies: a named navigation landmark
// holding a list with one item per crumb, a link in each item above the
// current page and the current page's text in the last.
function expectedTree(variant) {
  const { links: labels, current } = trails[variant];
  return [
    `- navigation "${landmarkNames[variant]}":`,
    "  - list:",
    ...labels.flatMap((label) => [
      "    - listitem:",
      `      - link "${label}":`,
      `        - /url: ${urls[variant]}`,
    ]),
    `    - listitem: ${current}`,
  ].join("\n");
}

/**
 * Scenario: at 1280px and at 320px, where only the parent link shows, read
 * the accessibility tree of the breadcrumb and the element that holds its
 * crumbs.
 * Expected: one navigation landmark with the example's name holds an ordered
 * list with an item per crumb, a link for each page above the current one,
 * from Home down, and the current page last. The collapsed crumbs stay in
 * the tree.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/
 */
async function expectTrailTree(page, variant) {
  for (const viewport of [fullViewport, narrowViewport]) {
    await page.setViewportSize(viewport);
    expect(
      await page.locator("nav").ariaSnapshot(),
      `The breadcrumb tree at ${viewport.width}px`,
    ).toBe(expectedTree(variant));
  }
  expect(
    await page.locator("nav.usa-breadcrumb > ol.usa-breadcrumb__list").count(),
    "Ordered lists in the breadcrumb",
  ).toBe(1);
}

/**
 * Scenario: read aria-current on every crumb and link, and look for a link
 * in the last crumb.
 * Expected: the last crumb, the current page, carries aria-current="page"
 * and holds no link; no other crumb and no link carries aria-current.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/
 */
async function expectCurrentPageExposed(page) {
  const crumbs = await page.locator(items).evaluateAll((elements) =>
    elements.map((item) => ({
      text: item.textContent,
      current: item.getAttribute("aria-current"),
      links: item.querySelectorAll("a").length,
    })),
  );
  const last = crumbs.at(-1);
  expect(
    last.current ?? "no aria-current",
    `The current page, "${normalizeSpace(last.text)}", must carry aria-current="page"`,
  ).toBe("page");
  expect(last.links, "Links in the current page item").toBe(0);
  for (const crumb of crumbs.slice(0, -1))
    expect(
      crumb.current ?? "no aria-current",
      `"${normalizeSpace(crumb.text)}" must not carry aria-current`,
    ).toBe("no aria-current");
  expect(
    await page.locator(`${links}[aria-current]`).count(),
    "Links with aria-current",
  ).toBe(0);
}

describe("default variant", () => {
  test("[BC-S01] The navigation landmark holds the trail as an ordered list at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectTrailTree(page, "default");
  });

  test("[BC-S02] Only the current page item is exposed with aria-current", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectCurrentPageExposed(page);
  });
});

describe("truncate variant", () => {
  test("[BC-S01] The navigation landmark holds the trail as an ordered list at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectTrailTree(page, "truncate");
  });

  test("[BC-S02] Only the current page item is exposed with aria-current", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectCurrentPageExposed(page);
  });
});

describe("metadata integration", () => {
  test("[BC-S01] The navigation landmark holds the trail as an ordered list at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectTrailTree(page, "metadata");
  });

  test("[BC-S02] Only the current page item is exposed with aria-current", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectCurrentPageExposed(page);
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
   * Scenario: give the list role="none", flattening it out of the tree, then
   * run the tree check.
   * Expected: the check rejects the tree, which no longer shows the crumbs
   * as a list.
   */
  test("[BC-S01] A trail without its list role fails the tree check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(".usa-breadcrumb__list")
      .evaluate((list) => list.setAttribute("role", "none"));
    await expect(expectTrailTree(page, "default")).rejects.toThrow(
      "The breadcrumb tree at 1280px",
    );
  });

  /**
   * Scenario: move aria-current="page" from the current page item to the
   * "Contracting assistance programs" link, then run the current state
   * check.
   * Expected: the check rejects the current page, which no longer carries
   * aria-current.
   */
  test("[BC-S02] A current state on the parent link fails the current state check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(items)
      .last()
      .evaluate((item) => {
        item.removeAttribute("aria-current");
      });
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("aria-current", "page"));
    await expect(expectCurrentPageExposed(page)).rejects.toThrow(
      'must carry aria-current="page"',
    );
  });
});
