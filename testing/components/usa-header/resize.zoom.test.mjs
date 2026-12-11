import { describe, expect, test } from "vitest";
import { chromium } from "playwright";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { focusedDescription, isFocused } from "#support/focus.mjs";
import {
  expectLabelsFit,
  expectLabelsOnScreen,
  expectTightLabelsFit,
} from "#support/layout.mjs";
import {
  dimensions,
  expectActualZoom,
  openZoomedHeader,
} from "#components/usa-header/zoom.mjs";
import {
  expectDesktopLabelsFit,
  expectPanelLabelsFit,
} from "#components/usa-header/fit.mjs";
import {
  closeButton,
  layouts,
  menuButton,
  navPanel,
  submenuButton,
  submenuFor,
  tabFromStart,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
  expectMobileNavOpen,
} from "#components/usa-header/assertions.mjs";

const server = useFixtureServer(startFixtureServer);

async function withZoomedHeader(variant, factor, run) {
  const zoomed = await openZoomedHeader(server.url, { variant, factor });
  try {
    await expectActualZoom(zoomed, factor);
    await run(zoomed.page, variant);
    await expectActualZoom(zoomed, factor);
  } finally {
    await zoomed.close();
  }
}

async function expectFocusLeftOn(page, locator, action) {
  expect(
    await isFocused(locator),
    `${action} must leave focus on the expected control, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

/**
 * Scenario: 125% Chromium zoom in a 1024px viewport, which keeps the desktop
 * header. Check the labels, then Tab to the first submenu
 * button, open it with Enter, Tab into it and close it with Escape.
 * Expected: every header and submenu label fits and the submenu works from
 * the keyboard.
 */
async function expectDesktopUsable(page, variant) {
  expect(await menuButton(page).isVisible()).toBe(false);
  await expectDesktopLabelsFit(page, variant);
  const button = submenuButton(page, 0);
  await tabFromStart(page, button);
  await page.keyboard.press("Enter");
  await expectExpandedMatchesSubmenu(page, button, true);
  await page.keyboard.press("Tab");
  await expectFocusLeftOn(
    page,
    (await submenuFor(page, button)).locator("a").first(),
    "Tab from an open submenu button",
  );
  await page.keyboard.press("Escape");
  await expectExpandedMatchesSubmenu(page, button, false);
  await expectFocusLeftOn(page, button, "Escape in a submenu");
}

/**
 * Scenario: 200% Chromium zoom in a 640px viewport, which shows the menu
 * button. Open the panel with the keyboard, check its labels and
 * each submenu's, then press Escape.
 * Expected: every label fits, and Escape closes the panel and returns focus
 * to the menu button.
 */
async function expectPanelUsable(page, variant) {
  expect(await menuButton(page).isVisible()).toBe(true);
  await expectPanelLabelsFit(page, variant);
  await page.keyboard.press("Escape");
  await expectMobileNavClosed(page);
  await expectFocusLeftOn(page, menuButton(page), "Escape in the panel");
}

// The focused element's position among every link, button and field in the
// panel, shown or not (-1 when focus is outside the panel), whether it is a
// collapsed submenu button, and its box.
const focusInPanel = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    const controls = [
      ...document.querySelectorAll(
        ".usa-nav a, .usa-nav button, .usa-nav input",
      ),
    ];
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return {
      index: controls.indexOf(element),
      collapsedSubmenu:
        element.matches(".usa-nav__primary > li > button") &&
        element.getAttribute("aria-expanded") === "false",
      box: { left, right, top, bottom },
      viewport: {
        width: document.documentElement.clientWidth,
        height: window.innerHeight,
      },
    };
  });

// Links, buttons and fields shown in the panel with every submenu collapsed.
const collapsedPanelControls = (page) =>
  navPanel(page).locator("a, button, input").filter({ visible: true }).count();

/**
 * Scenario: 400% Chromium zoom in a 320px viewport. Check the
 * closed header, open the panel with the keyboard and check its labels and
 * each submenu's. Close and reopen it with the keyboard, then Tab round the
 * panel, pressing Enter on each collapsed submenu button on the way.
 * Expected: nothing scrolls horizontally, and Tab visits every panel control and
 * submenu link, each inside the viewport when it takes focus, and comes back
 * to the close button.
 */
async function expectPanelReflows(page, variant) {
  expect((await dimensions(page)).width).toBe(320);
  await expectLabelsOnScreen(page, {
    selector: ".usa-logo__text a, .usa-menu-btn",
    noun: "Header",
    count: 2,
  });
  await expectPanelLabelsFit(page, variant);
  await page.keyboard.press("Escape");
  await expectMobileNavClosed(page);
  await page.keyboard.press("Enter");
  await expectMobileNavOpen(page);
  const expected =
    (await collapsedPanelControls(page)) +
    layouts[variant].submenuLinks.reduce((sum, links) => sum + links, 0);
  const visited = new Set([(await focusInPanel(page)).index]);
  const outside = [];
  for (let press = 0; press < expected + 4; press += 1) {
    await page.keyboard.press("Tab");
    if (await isFocused(closeButton(page))) break;
    const focused = await focusInPanel(page);
    expect(
      focused.index,
      `Tab must stay in the open panel, not ${await focusedDescription(page)}`,
    ).toBeGreaterThanOrEqual(0);
    visited.add(focused.index);
    const { box, viewport } = focused;
    if (
      box.left < -1 ||
      box.right > viewport.width + 1 ||
      box.top < -1 ||
      box.bottom > viewport.height + 1
    )
      outside.push(`${await focusedDescription(page)} ${JSON.stringify(box)}`);
    if (focused.collapsedSubmenu) await page.keyboard.press("Enter");
  }
  await expectFocusLeftOn(page, closeButton(page), "Tab round the panel");
  expect(outside, "Focused panel controls outside the viewport").toEqual([]);
  expect(visited.size, "Tab must visit every panel control").toBe(expected);
}

describe("default variant", () => {
  test("[HD-Z01] Header and submenu labels fit and the submenu works by keyboard at 125% zoom", async () => {
    await withZoomedHeader("default", 1.25, expectDesktopUsable);
  });

  test("[HD-Z01] Panel and submenu labels fit and Escape closes the panel at 200% zoom", async () => {
    await withZoomedHeader("default", 2, expectPanelUsable);
  });

  test("[HD-Z02] The panel fits at 400% zoom with every control reachable by Tab", async () => {
    await withZoomedHeader("default", 4, expectPanelReflows);
  });
});

describe("megamenu variant", () => {
  test("[HD-Z01] Header and submenu labels fit and the submenu works by keyboard at 125% zoom", async () => {
    await withZoomedHeader("megamenu", 1.25, expectDesktopUsable);
  });

  test("[HD-Z01] Panel and submenu labels fit and Escape closes the panel at 200% zoom", async () => {
    await withZoomedHeader("megamenu", 2, expectPanelUsable);
  });

  test("[HD-Z02] The panel fits at 400% zoom with every control reachable by Tab", async () => {
    await withZoomedHeader("megamenu", 4, expectPanelReflows);
  });
});

describe("extended variant", () => {
  test("[HD-Z01] Header and submenu labels fit and the submenu works by keyboard at 125% zoom", async () => {
    await withZoomedHeader("extended", 1.25, expectDesktopUsable);
  });

  test("[HD-Z01] Panel and submenu labels fit and Escape closes the panel at 200% zoom", async () => {
    await withZoomedHeader("extended", 2, expectPanelUsable);
  });

  test("[HD-Z02] The panel fits at 400% zoom with every control reachable by Tab", async () => {
    await withZoomedHeader("extended", 4, expectPanelReflows);
  });
});

describe("extended megamenu variant", () => {
  test("[HD-Z01] Header and submenu labels fit and the submenu works by keyboard at 125% zoom", async () => {
    await withZoomedHeader("extended-megamenu", 1.25, expectDesktopUsable);
  });

  test("[HD-Z01] Panel and submenu labels fit and Escape closes the panel at 200% zoom", async () => {
    await withZoomedHeader("extended-megamenu", 2, expectPanelUsable);
  });

  test("[HD-Z02] The panel fits at 400% zoom with every control reachable by Tab", async () => {
    await withZoomedHeader("extended-megamenu", 4, expectPanelReflows);
  });
});

/**
 * A test-only page, never the product fixture, proves the tight label check
 * rejects the failure it exists to catch, on the kind of label the label fit
 * check cannot measure.
 * Scenario: two links whose line height is below their text height, then the
 * same links narrowed to 20px, then wrapped onto more lines than their
 * height holds.
 * Expected: the label fit check rejects the tight links, the tight label
 * check accepts them, and it rejects both the narrow and the wrapped links.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[HD-Z01] A tight label narrower or shorter than its text fails the tight label check", async () => {
    const browser = await chromium.launch({ channel: "chromium" });
    try {
      const page = await browser.newPage();
      await page.setContent(
        '<style>a { display: inline-block; font-size: 14.88px; line-height: 0.9; white-space: nowrap; }</style><p><a href="#one">Secondary link</a> <a href="#two">Another secondary link</a></p>',
      );
      const labels = { selector: "a", noun: "Control", count: 2 };
      await expect(expectLabelsFit(page, labels)).rejects.toThrow(
        /Text extends outside label 1/,
      );
      await expectTightLabelsFit(page, labels);
      await page.addStyleTag({ content: "a { width: 20px; }" });
      await expect(expectTightLabelsFit(page, labels)).rejects.toThrow(
        /Secondary link text run 1 runs wider than the label/,
      );
      await page.addStyleTag({
        content:
          "a { width: 60px; height: 1lh; white-space: normal; word-spacing: 0.16em; }",
      });
      await expect(expectTightLabelsFit(page, labels)).rejects.toThrow(
        /Another secondary link is [\d.]+px tall for 3 lines/,
      );
    } finally {
      await browser.close();
    }
  });
});
