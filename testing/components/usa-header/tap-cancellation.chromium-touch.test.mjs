import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import {
  menuButton,
  navPanel,
  submenuButton,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
} from "#components/usa-header/assertions.mjs";

// Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
// trusted touch phases. Pixel 7 emulation, 412px wide, shows the mobile
// header; it is not physical-device evidence.
// https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html
const withDevicePage = useDeviceBrowser({ startFixtureServer });

async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    await expect.poll(() => menuButton(page).isVisible()).toBe(true);
    await expectMobileNavClosed(page);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "button",
      describe: "class",
    });
    await run({ page, touches, touch: await cdpTouch(page) });
  });
}

const panelVisible = (page) => navPanel(page).isVisible();

// The panel slides in over 0.3s; its buttons move until the animation ends.
const panelSettled = (page) =>
  navPanel(page).evaluate((panel) =>
    Promise.all(panel.getAnimations().map(({ finished }) => finished)),
  );

/**
 * Scenario: trusted Chromium touch down on the menu button, then release on
 * it.
 * Expected: the panel stays closed while the finger is down and opens on
 * release.
 */
async function expectMenuOpensOnRelease({ page, touches, touch }) {
  const point = await centerOf(menuButton(page));
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: "usa-menu-btn",
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(await panelVisible(page), "Touch down must not open the menu").toBe(
    false,
  );
  await touch("touchEnd");
  await expect.poll(() => panelVisible(page)).toBe(true);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: "usa-menu-btn",
  });
}

/**
 * Scenario: trusted Chromium touch down on the menu button, move to the page
 * content at the left edge, then release.
 * Expected: the cancelled touch leaves the panel closed; a following press
 * and release opens it, so the button was operable all along.
 */
async function expectMenuMoveOffCancels({ page, touches, touch }) {
  const point = await centerOf(menuButton(page));
  const outside = await pointOutside(page, point, "button");
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: "usa-menu-btn" },
    {
      type: "touchmove",
      trusted: true,
      count: 1,
      target: "usa-menu-btn",
      ...outside,
    },
    { type: "touchend", trusted: true, count: 0, target: "usa-menu-btn" },
  ]);
  await nextFrames(page);
  await expectMobileNavClosed(page);
  await touch("touchStart", point);
  await touch("touchEnd");
  await expect.poll(() => panelVisible(page)).toBe(true);
}

/**
 * Scenario: open the panel, touch down on its first submenu button, move onto
 * the overlay beside the panel and release; then press and release on the
 * button.
 * Expected: the cancelled touch neither expands the submenu nor closes the
 * panel through the overlay; the full press and release expands it.
 */
async function expectSubmenuMoveOffCancels({ page, touches, touch }) {
  await touch("touchStart", await centerOf(menuButton(page)));
  await touch("touchEnd");
  await expect.poll(() => panelVisible(page)).toBe(true);
  await panelSettled(page);
  const button = submenuButton(page, 0);
  await expectExpandedMatchesSubmenu(page, button, false);
  const point = await centerOf(button);
  const outside = await pointOutside(page, point, "button");
  await touches.clear();
  await touch("touchStart", point);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  const buttonClass = await button.getAttribute("class");
  expect((await touches.events()).map((event) => event.target)).toEqual([
    buttonClass,
    buttonClass,
    buttonClass,
  ]);
  await nextFrames(page);
  expect(await panelVisible(page), "Moving off must not close the panel").toBe(
    true,
  );
  await expectExpandedMatchesSubmenu(page, button, false);
  await touch("touchStart", point);
  await nextFrames(page);
  await expectExpandedMatchesSubmenu(page, button, false);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
  await expectExpandedMatchesSubmenu(page, button, true);
}

describe("default variant", () => {
  test("[HD-T01] Touching the menu button opens the menu only on release", async () => {
    await withTouchPage("default", expectMenuOpensOnRelease);
  });

  test("[HD-T01] Moving off the menu button before release cancels it", async () => {
    await withTouchPage("default", expectMenuMoveOffCancels);
  });

  test("[HD-T01] Moving off a submenu button before release cancels it", async () => {
    await withTouchPage("default", expectSubmenuMoveOffCancels);
  });
});

describe("megamenu variant", () => {
  test("[HD-T01] Touching the menu button opens the menu only on release", async () => {
    await withTouchPage("megamenu", expectMenuOpensOnRelease);
  });

  test("[HD-T01] Moving off the menu button before release cancels it", async () => {
    await withTouchPage("megamenu", expectMenuMoveOffCancels);
  });

  test("[HD-T01] Moving off a submenu button before release cancels it", async () => {
    await withTouchPage("megamenu", expectSubmenuMoveOffCancels);
  });
});

describe("extended variant", () => {
  test("[HD-T01] Touching the menu button opens the menu only on release", async () => {
    await withTouchPage("extended", expectMenuOpensOnRelease);
  });

  test("[HD-T01] Moving off the menu button before release cancels it", async () => {
    await withTouchPage("extended", expectMenuMoveOffCancels);
  });

  test("[HD-T01] Moving off a submenu button before release cancels it", async () => {
    await withTouchPage("extended", expectSubmenuMoveOffCancels);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-T01] Touching the menu button opens the menu only on release", async () => {
    await withTouchPage("extended-megamenu", expectMenuOpensOnRelease);
  });

  test("[HD-T01] Moving off the menu button before release cancels it", async () => {
    await withTouchPage("extended-megamenu", expectMenuMoveOffCancels);
  });

  test("[HD-T01] Moving off a submenu button before release cancels it", async () => {
    await withTouchPage("extended-megamenu", expectSubmenuMoveOffCancels);
  });
});
