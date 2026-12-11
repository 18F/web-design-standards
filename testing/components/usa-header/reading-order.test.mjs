import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import {
  allSubmenuButtons,
  layouts,
  mobileViewport,
  navPanel,
  submenuFor,
} from "#components/usa-header/header.mjs";
import { openMobileNavWithKeyboard } from "#components/usa-header/assertions.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";

// Order needs at least two elements to compare.
const boxesOf = async (locator) => {
  const boxes = [];
  expect(
    await locator.count(),
    "Elements in the reading order",
  ).toBeGreaterThan(1);
  for (const element of await locator.all()) {
    const box = await element.boundingBox();
    expect(
      box,
      "Each element in the reading order must be rendered",
    ).not.toBeNull();
    boxes.push(box);
  }
  return boxes;
};

/**
 * Scenario: compare document order with rendered position in the desktop
 * layout, with each submenu open, and in the open mobile panel.
 * Expected: the site title precedes the navigation; primary items, secondary
 * links and the search field and button each read left to right; submenu
 * links read down each column and columns left to right; the mobile panel
 * reads top to bottom.
 */
async function expectReadingOrderMatchesLayout(page, variant) {
  const title = await page.locator(".usa-logo").boundingBox();
  const nav = await page.locator(".usa-nav__primary").boundingBox();
  expect(title.x < nav.x || title.y + title.height <= nav.y).toBe(true);
  expectFlowOrder(
    await boxesOf(page.locator(".usa-nav__primary > li > :is(a, button)")),
    { description: "Primary navigation" },
  );
  if (layouts[variant].secondary.length)
    expectFlowOrder(
      await boxesOf(page.locator(".usa-nav__secondary-links a")),
      { description: "Secondary links" },
    );
  expectFlowOrder(
    await boxesOf(page.locator(".usa-search :is(input, button)")),
    { description: "Search" },
  );
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    expectFlowOrder(
      await boxesOf((await submenuFor(page, button)).locator("a")),
      { description: "Submenu links" },
    );
    await button.click();
  }
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  expectFlowOrder(
    await boxesOf(
      navPanel(page).locator("a, button, input").filter({ visible: true }),
    ),
    { description: "Mobile navigation panel" },
  );
}

describe("default variant", () => {
  test("[HD-O01] Reading order matches the visual order", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectReadingOrderMatchesLayout(page, "default");
  });
});

describe("megamenu variant", () => {
  test("[HD-O01] Reading order matches the visual order", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectReadingOrderMatchesLayout(page, "megamenu");
  });
});

describe("extended variant", () => {
  test("[HD-O01] Reading order matches the visual order", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectReadingOrderMatchesLayout(page, "extended");
  });
});

describe("extended megamenu variant", () => {
  test("[HD-O01] Reading order matches the visual order", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectReadingOrderMatchesLayout(page, "extended-megamenu");
  });
});
