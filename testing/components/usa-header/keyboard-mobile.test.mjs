import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import { focusedDescription, isFocused, tabTo } from "#support/focus.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  allSubmenuButtons,
  closeButton,
  headerTabLimit,
  menuButton,
  mobileViewport,
  navPanel,
  submenuFor,
  tabFromStart,
} from "#components/usa-header/header.mjs";
import {
  expectExpandedMatchesSubmenu,
  expectMobileNavClosed,
  expectMobileNavOpen,
  openMobileHeader,
  openMobileNavWithKeyboard,
} from "#components/usa-header/assertions.mjs";

// Mobile layout (800px, below the 1024px header breakpoint): the menu button
// opens the slide-in navigation panel, which traps focus until it closes.

async function expectFocusOnMenuButton(page, action) {
  expect(
    await isFocused(menuButton(page)),
    `${action} must return focus to the menu button, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

/**
 * Scenario: Tab to the menu button and press Enter; close with Escape, then
 * Tab back and open it with Space.
 * Expected: each key opens the panel and moves focus to its close button, the
 * first control in the panel.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 */
async function expectKeysOpenPanel(page) {
  await openMobileNavWithKeyboard(page);
  await page.keyboard.press("Escape");
  await expectMobileNavClosed(page);
  await expectFocusOnMenuButton(page, "Escape");
  await page.keyboard.press("Space");
  await expectMobileNavOpen(page);
}

/**
 * Scenario: open the panel with the keyboard, Tab to a navigation item and
 * press Escape.
 * Expected: the panel closes and focus returns to the menu button.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 */
async function expectEscapeClosesPanel(page) {
  await openMobileNavWithKeyboard(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expectMobileNavClosed(page);
  await expectFocusOnMenuButton(page, "Escape");
}

/**
 * Scenario: open the panel with the keyboard and press Enter on the focused
 * close button; open it again and click the close button.
 * Expected: both close the panel and return focus to the menu button.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 */
async function expectCloseButtonClosesPanel(page) {
  await openMobileNavWithKeyboard(page);
  await page.keyboard.press("Enter");
  await expectMobileNavClosed(page);
  await expectFocusOnMenuButton(page, "The close button");
  await page.keyboard.press("Enter");
  await expectMobileNavOpen(page);
  await closeButton(page).click();
  await expectMobileNavClosed(page);
  await expectFocusOnMenuButton(page, "Clicking the close button");
}

const panelControls = (page) =>
  navPanel(page).locator("a, button, input").filter({ visible: true });

// Whether the topmost element at the focused control's center is that
// control, or text inside it.
const focusedUncovered = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    const box = element.getBoundingClientRect();
    return element.contains(
      document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
    );
  });

/**
 * Scenario: open the panel and press Tab once more than it has controls, then
 * Shift+Tab the same number of times.
 * Expected: focus visits every panel control in document order and wraps from
 * the last to the close button and back; it never reaches the page behind,
 * and each focused control is uncovered.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
 */
async function expectFocusWrapsInsidePanel(page) {
  await openMobileNavWithKeyboard(page);
  const controls = await panelControls(page).all();
  expect(controls.length).toBeGreaterThan(3);
  const forward = [...controls.slice(1), controls[0]];
  for (const control of forward) {
    await page.keyboard.press("Tab");
    expect(
      await isFocused(control),
      `Tab reached ${await focusedDescription(page)}`,
    ).toBe(true);
    expect(await focusedUncovered(page)).toBe(true);
  }
  for (const control of [...controls].reverse()) {
    await page.keyboard.press("Shift+Tab");
    expect(
      await isFocused(control),
      `Shift+Tab reached ${await focusedDescription(page)}`,
    ).toBe(true);
    expect(await focusedUncovered(page)).toBe(true);
  }
}

/**
 * Scenario: in the open panel, Tab to each submenu button, press Enter, Tab
 * to its first link, Shift+Tab back and press Space.
 * Expected: the submenu expands in place below its button with aria-expanded
 * true, its first link takes focus, and Space collapses it again.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
 */
async function expectPanelSubmenusExpandInPlace(page) {
  await openMobileNavWithKeyboard(page);
  for (const button of await allSubmenuButtons(page)) {
    await tabTo(page, button, { limit: headerTabLimit });
    await page.keyboard.press("Enter");
    await expectExpandedMatchesSubmenu(page, button, true);
    const submenu = await submenuFor(page, button);
    const buttonBox = await button.boundingBox();
    const submenuBox = await submenu.boundingBox();
    expect(submenuBox.y).toBeGreaterThanOrEqual(
      buttonBox.y + buttonBox.height - 1,
    );
    await page.keyboard.press("Tab");
    expect(await isFocused(submenu.locator("a").first())).toBe(true);
    await page.keyboard.press("Shift+Tab");
    expect(await isFocused(button)).toBe(true);
    await page.keyboard.press("Space");
    await expectExpandedMatchesSubmenu(page, button, false);
  }
}

/**
 * Scenario: open the panel at 800px, widen the window to 1280px, then Tab
 * through the header.
 * Expected: the panel closes itself, the page behind is exposed again, the
 * desktop navigation shows with its submenus collapsed, and Tab moves from
 * the header to the page with no trap left behind.
 */
async function expectWideningClosesPanel(page) {
  await openMobileNavWithKeyboard(page);
  await page.setViewportSize(desktopContext.viewport);
  // At this width the panel is the desktop navigation, so it stays visible.
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.body.classList.contains("usa-js-mobile-nav--active"),
      ),
    )
    .toBe(false);
  expect(await navPanel(page).getAttribute("class")).not.toContain(
    "is-visible",
  );
  expect(await menuButton(page).isVisible()).toBe(false);
  expect(await page.locator("[aria-hidden=true]:visible").count()).toBe(0);
  for (const button of await allSubmenuButtons(page)) {
    expect(await button.isVisible()).toBe(true);
    await expectExpandedMatchesSubmenu(page, button, false);
  }
  await tabFromStart(page, page.locator("#page-link"));
}

/**
 * Scenario: open the first desktop submenu, narrow the window to 800px and
 * open the panel with the keyboard.
 * Expected: in the panel every submenu button's aria-expanded still matches
 * whether its submenu shows.
 */
async function expectNarrowingKeepsSubmenuState(page) {
  const [first] = await allSubmenuButtons(page);
  await first.click();
  await expectExpandedMatchesSubmenu(page, first, true);
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  for (const button of await allSubmenuButtons(page))
    await expectExpandedMatchesSubmenu(
      page,
      button,
      (await button.getAttribute("aria-expanded")) === "true",
    );
}

describe("default variant at 800px", () => {
  test("[HD-K08] Enter and Space on the menu button open the panel and focus its close button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectKeysOpenPanel(page);
  });

  test("[HD-K09] Escape closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectEscapeClosesPanel(page);
  });

  test("[HD-K10] The close button closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectCloseButtonClosesPanel(page);
  });

  test("[HD-K11] Tab and Shift+Tab wrap inside the open panel", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectFocusWrapsInsidePanel(page);
  });

  test("[HD-K12] Submenus in the panel expand in place from the keyboard", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectPanelSubmenusExpandInPlace(page);
  });

  test("[HD-K13] Widening the window closes the open panel and restores the page", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "default");
    await expectWideningClosesPanel(page);
  });
});

describe("megamenu variant at 800px", () => {
  test("[HD-K08] Enter and Space on the menu button open the panel and focus its close button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectKeysOpenPanel(page);
  });

  test("[HD-K09] Escape closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectEscapeClosesPanel(page);
  });

  test("[HD-K10] The close button closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectCloseButtonClosesPanel(page);
  });

  test("[HD-K11] Tab and Shift+Tab wrap inside the open panel", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectFocusWrapsInsidePanel(page);
  });

  test("[HD-K12] Submenus in the panel expand in place from the keyboard", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "megamenu");
    await expectPanelSubmenusExpandInPlace(page);
  });
});

describe("extended variant at 800px", () => {
  test("[HD-K08] Enter and Space on the menu button open the panel and focus its close button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectKeysOpenPanel(page);
  });

  test("[HD-K09] Escape closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectEscapeClosesPanel(page);
  });

  test("[HD-K10] The close button closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectCloseButtonClosesPanel(page);
  });

  test("[HD-K11] Tab and Shift+Tab wrap inside the open panel", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectFocusWrapsInsidePanel(page);
  });

  test("[HD-K12] Submenus in the panel expand in place from the keyboard", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended");
    await expectPanelSubmenusExpandInPlace(page);
  });
});

describe("extended megamenu variant at 800px", () => {
  test("[HD-K08] Enter and Space on the menu button open the panel and focus its close button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectKeysOpenPanel(page);
  });

  test("[HD-K09] Escape closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectEscapeClosesPanel(page);
  });

  test("[HD-K10] The close button closes the panel and returns focus to the menu button", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectCloseButtonClosesPanel(page);
  });

  test("[HD-K11] Tab and Shift+Tab wrap inside the open panel", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectFocusWrapsInsidePanel(page);
  });

  test("[HD-K12] Submenus in the panel expand in place from the keyboard", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectPanelSubmenusExpandInPlace(page);
  });

  test("[HD-K13] Widening the window closes the open panel and restores the page", async ({
    page,
    openHeader,
  }) => {
    await openMobileHeader(page, openHeader, "extended-megamenu");
    await expectWideningClosesPanel(page);
  });
});

describe("default variant at 1280px narrowed to 800px", () => {
  test("[HD-K14] Narrowing the window keeps each submenu's expanded state accurate", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectNarrowingKeepsSubmenuState(page);
  });
});

describe("extended megamenu variant at 1280px narrowed to 800px", () => {
  test("[HD-K14] Narrowing the window keeps each submenu's expanded state accurate", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectNarrowingKeepsSubmenuState(page);
  });
});
