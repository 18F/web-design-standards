import { describe, expect, test } from "vitest";
import { expectLabelsOnScreen } from "#support/layout.mjs";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import {
  allSubmenuButtons,
  closeButton,
  layouts,
  menuButton,
  navPanel,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
} from "#components/usa-header/assertions.mjs";
import { longPage, primaryItems } from "#components/usa-header/fit.mjs";

// Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
// useful browser evidence, not a claim about physical-device behavior. Both
// devices are narrower than the 1024px header breakpoint in either
// orientation, so they show the menu button and the slide-in panel.
const withFixturePage = useDeviceBrowser({ startFixtureServer });

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    await expect.poll(() => menuButton(page).isVisible()).toBe(true);
    await expectMobileNavClosed(page);
    await run({ page, variant });
  });
}

// The panel slides in over 0.3s; its controls move until the animation ends.
const panelSettled = (page) =>
  navPanel(page).evaluate((panel) =>
    Promise.all(panel.getAnimations().map(({ finished }) => finished)),
  );

async function tapOpenPanel(page) {
  await menuButton(page).tap();
  await expect.poll(() => navPanel(page).isVisible()).toBe(true);
  await panelSettled(page);
}

/**
 * Scenario: with trusted single-finger taps, open the menu, expand and
 * collapse each submenu, then close the menu.
 * Expected: every tap acts once, on release, on the control it touched.
 */
async function expectTapsOperateMenu({ page }) {
  const touches = await recordTouches(page, {
    within: "button",
    describe: "class",
  });
  const tapped = [await menuButton(page).getAttribute("class")];
  await tapOpenPanel(page);
  for (const button of await allSubmenuButtons(page)) {
    const buttonClass = await button.getAttribute("class");
    await button.tap();
    await expectExpandedMatchesSubmenu(page, button, true);
    await button.tap();
    await expectExpandedMatchesSubmenu(page, button, false);
    tapped.push(buttonClass, buttonClass);
  }
  tapped.push(await closeButton(page).getAttribute("class"));
  await closeButton(page).tap();
  await expectMobileNavClosed(page);
  expect(await touches.events()).toMatchObject(
    tapped.map((button) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: button,
    })),
  );
}

// Every label in the open panel, and in each submenu as it expands, fits
// without clipping, overlap or horizontal scrolling; the panel lies inside the
// viewport's width and scrolls to its last control.
async function expectOpenPanelFits(page, variant) {
  const { primary, secondary, submenuLinks } = layouts[variant];
  await expectLabelsOnScreen(page, {
    selector: `${primaryItems}, .usa-nav__secondary-links a`,
    noun: "Navigation panel",
    count: primary.length + secondary.length,
  });
  const panel = await navPanel(page).boundingBox();
  const viewport = page.viewportSize();
  expect(panel.x, "The panel must start inside the viewport").toBeGreaterThan(
    -1,
  );
  expect(
    panel.x + panel.width,
    "The panel must end inside the viewport",
  ).toBeLessThanOrEqual(viewport.width + 1);
  for (const [index, button] of (await allSubmenuButtons(page)).entries()) {
    await button.tap();
    await expectLabelsOnScreen(page, {
      selector: `#${await button.getAttribute("aria-controls")} a`,
      noun: "Navigation panel",
      count: submenuLinks[index],
    });
    await button.tap();
  }
  const last = navPanel(page)
    .locator("a, button, input")
    .filter({ visible: true })
    .last();
  await last.scrollIntoViewIfNeeded();
  const box = await last.boundingBox();
  expect(
    box.y + box.height,
    "The panel must scroll its last control into view",
  ).toBeLessThanOrEqual(viewport.height + 1);
  expect(box.y).toBeGreaterThanOrEqual(-1);
}

/**
 * Scenario: open the panel by tap in portrait, check it, rotate to landscape
 * with the panel open and check it again.
 * Expected: in both orientations every label fits, nothing scrolls horizontally
 * and every control in the panel can be scrolled into view.
 */
async function expectPanelFitsBothOrientations({ page, variant }) {
  await page.addStyleTag({ content: longPage });
  expect(await isOrientation(page, "portrait")).toBe(true);
  await tapOpenPanel(page);
  await expectOpenPanelFits(page, variant);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  expect(
    await navPanel(page).isVisible(),
    "The panel must stay open after rotation",
  ).toBe(true);
  await expectOpenPanelFits(page, variant);
}

describe("default variant", () => {
  test("[HD-T02] Single taps open the menu, toggle each submenu and close the menu", async () => {
    await withDevicePage("default", expectTapsOperateMenu);
  });

  test("[HD-T03] The open panel fits the device in portrait and landscape", async () => {
    await withDevicePage("default", expectPanelFitsBothOrientations);
  });
});

describe("megamenu variant", () => {
  test("[HD-T02] Single taps open the menu, toggle each submenu and close the menu", async () => {
    await withDevicePage("megamenu", expectTapsOperateMenu);
  });

  test("[HD-T03] The open panel fits the device in portrait and landscape", async () => {
    await withDevicePage("megamenu", expectPanelFitsBothOrientations);
  });
});

describe("extended variant", () => {
  test("[HD-T02] Single taps open the menu, toggle each submenu and close the menu", async () => {
    await withDevicePage("extended", expectTapsOperateMenu);
  });

  test("[HD-T03] The open panel fits the device in portrait and landscape", async () => {
    await withDevicePage("extended", expectPanelFitsBothOrientations);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-T02] Single taps open the menu, toggle each submenu and close the menu", async () => {
    await withDevicePage("extended-megamenu", expectTapsOperateMenu);
  });

  test("[HD-T03] The open panel fits the device in portrait and landscape", async () => {
    await withDevicePage("extended-megamenu", expectPanelFitsBothOrientations);
  });
});
