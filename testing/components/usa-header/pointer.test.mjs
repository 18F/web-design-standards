import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  allSubmenuButtons,
  closeButton,
  menuButton,
  mobileViewport,
  navPanel,
  submenuButton,
  visibleControls,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
  openMobileNavWithKeyboard,
} from "#components/usa-header/assertions.mjs";

const searchButton = (page) => page.locator(".usa-search button[type=submit]");

const center = async (locator) => {
  const box = await locator.boundingBox();
  expect(box, "The pointer target must be rendered").not.toBeNull();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// A point on the page heading, outside the header and every control.
async function pointOffHeader(page) {
  const point = await center(page.locator("main h1"));
  expect(
    await page.evaluate(
      ({ x, y }) =>
        !document.elementFromPoint(x, y).closest("header, a, button"),
      point,
    ),
    "The release point must be outside the header",
  ).toBe(true);
  return point;
}

// A point in the open panel's empty lower area, away from every control.
async function emptyPanelPoint(page) {
  const box = await navPanel(page).boundingBox();
  const point = { x: box.x + 16, y: box.y + box.height - 16 };
  expect(
    await page.evaluate(({ x, y }) => {
      const element = document.elementFromPoint(x, y);
      return (
        element.closest(".usa-nav") !== null &&
        !element.closest("a, button, input")
      );
    }, point),
    "The release point must be empty panel space",
  ).toBe(true);
  return point;
}

// Presses the primary mouse button on `target`, moves to `away` and
// releases there.
async function pressAndMoveOff(page, target, away) {
  const start = await center(target);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(away.x, away.y, { steps: 4 });
  await page.mouse.up();
}

// Counts form submissions without preventing them.
async function observeSubmissions(page) {
  await page.evaluate(() => {
    window.headerSubmissions = 0;
    document.addEventListener("submit", () => {
      window.headerSubmissions += 1;
    });
  });
}

const submissions = (page) => page.evaluate(() => window.headerSubmissions);

/**
 * Scenario: on the desktop header, press the first submenu button and the
 * Search button, move off the header and release; then click each.
 * Expected: moving off before release opens nothing and submits nothing; a
 * full click opens the submenu and submits the search.
 */
async function expectDesktopPressCancels(page) {
  const button = submenuButton(page, 0);
  const away = await pointOffHeader(page);
  await pressAndMoveOff(page, button, away);
  await nextFrames(page);
  await expectExpandedMatchesSubmenu(page, button, false);
  await button.click();
  await expectExpandedMatchesSubmenu(page, button, true);
  await button.click();
  await expectExpandedMatchesSubmenu(page, button, false);

  await observeSubmissions(page);
  await expectNoContextChange(page, async () => {
    await pressAndMoveOff(page, searchButton(page), away);
    await nextFrames(page);
    expect(await submissions(page), "Moving off must not submit").toBe(0);
  });
  await Promise.all([
    page.waitForURL(/[?&]search=/),
    searchButton(page).click(),
  ]);
}

/**
 * Scenario: in the 800px layout, press the menu button, move off and
 * release; click it; then press the close button, move to empty panel space
 * and release; click it.
 * Expected: moving off leaves the panel as it was; a full click opens and
 * closes it.
 */
async function expectPanelPressCancels(page) {
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await pressAndMoveOff(page, menuButton(page), await pointOffHeader(page));
  await nextFrames(page);
  await expectMobileNavClosed(page);
  await openMobileNavWithKeyboard(page);
  const away = await emptyPanelPoint(page);
  await pressAndMoveOff(page, closeButton(page), away);
  await nextFrames(page);
  expect(await navPanel(page).isVisible(), "Moving off must not close").toBe(
    true,
  );
  await closeButton(page).click();
  await expectMobileNavClosed(page);
  await menuButton(page).click();
  await expect.poll(() => navPanel(page).isVisible()).toBe(true);
}

/**
 * Scenario: measure every visible link, button and field in the desktop
 * header, then each open submenu.
 * Expected: the pointer reaches each target at its center, and each holds
 * an uncovered 24px square or its 24px spacing circle meets no other
 * target.
 */
async function expectDesktopTargetsLargeEnough(page) {
  await expectTargetSizeMinimum(visibleControls(page), { minimumCount: 2 });
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    await expectTargetSizeMinimum(visibleControls(page), { minimumCount: 2 });
    await button.click();
  }
}

/**
 * Scenario: in the 800px layout, measure the menu button, then every
 * control in the open panel with each submenu expanded.
 * Expected: as for the desktop header.
 */
async function expectPanelTargetsLargeEnough(page) {
  await expect.poll(() => menuButton(page).isVisible()).toBe(true);
  await expectTargetSizeMinimum(visibleControls(page), { minimumCount: 2 });
  await openMobileNavWithKeyboard(page);
  const panelTargets = navPanel(page)
    .locator("a, button, input")
    .filter({ visible: true });
  await expectTargetSizeMinimum(panelTargets, { minimumCount: 2 });
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    await expectTargetSizeMinimum(panelTargets, { minimumCount: 2 });
  }
}

describe("default variant", () => {
  test("[HD-P01] Moving off a submenu or Search button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("default");
    await expectDesktopPressCancels(page);
  });

  test("[HD-P01] Moving off the menu or close button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("default");
    await expectPanelPressCancels(page);
  });

  test("[HD-P02] Desktop header targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectDesktopTargetsLargeEnough(page);
  });

  test("[HD-P02] Panel targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("default");
    await expectPanelTargetsLargeEnough(page);
  });

  /**
   * Scenario: shrink every primary navigation item to 12px square with no
   * margin or padding, then run the target size check on desktop.
   * Expected: the check rejects the items because each spacing circle meets
   * a neighbor.
   */
  test(
    "[HD-P02] A 12px navigation item pressed against its neighbors fails the target size check",
    { tags: ["control"] },
    async ({ page, openHeader }) => {
      await openHeader("default");
      await page.addStyleTag({
        content:
          ".usa-nav__primary > li { margin: 0 !important; padding: 0 !important; } .usa-nav__primary > li > :is(a, button) { width: 12px !important; height: 12px !important; min-width: 0 !important; padding: 0 !important; overflow: hidden; }",
      });
      await expect(expectDesktopTargetsLargeEnough(page)).rejects.toThrow(
        /12\.0x12\.0 CSS px .* circle meets/,
      );
    },
  );
});

describe("megamenu variant", () => {
  test("[HD-P01] Moving off a submenu or Search button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("megamenu");
    await expectDesktopPressCancels(page);
  });

  test("[HD-P01] Moving off the menu or close button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("megamenu");
    await expectPanelPressCancels(page);
  });

  test("[HD-P02] Desktop header targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectDesktopTargetsLargeEnough(page);
  });

  test("[HD-P02] Panel targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("megamenu");
    await expectPanelTargetsLargeEnough(page);
  });
});

describe("extended variant", () => {
  test("[HD-P01] Moving off a submenu or Search button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("extended");
    await expectDesktopPressCancels(page);
  });

  test("[HD-P01] Moving off the menu or close button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("extended");
    await expectPanelPressCancels(page);
  });

  test("[HD-P02] Desktop header targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectDesktopTargetsLargeEnough(page);
  });

  test("[HD-P02] Panel targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("extended");
    await expectPanelTargetsLargeEnough(page);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-P01] Moving off a submenu or Search button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await observeWindowRequests(page);
    await openHeader("extended-megamenu");
    await expectDesktopPressCancels(page);
  });

  test("[HD-P01] Moving off the menu or close button before release cancels it", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("extended-megamenu");
    await expectPanelPressCancels(page);
  });

  test("[HD-P02] Desktop header targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectDesktopTargetsLargeEnough(page);
  });

  test("[HD-P02] Panel targets are at least 24px or spaced apart", async ({
    page,
    openHeader,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openHeader("extended-megamenu");
    await expectPanelTargetsLargeEnough(page);
  });
});
