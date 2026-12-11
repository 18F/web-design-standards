import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import { controlledBy } from "#support/disclosure.mjs";
import {
  after,
  before,
  expectListOpen,
  linkNames,
  linksFor,
  mobileViewport,
  openWithKeyboard,
  tabToToggle,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Where Tab and Shift+Tab land after leaving each example's button and list.
 * The in-header example's desktop copy follows the header search; its mobile
 * copy sits between the site title and the menu button.
 */
const exits = {
  plain: { forward: after, backward: before },
  header: { forward: after, backward: ".usa-search [type=submit]" },
  mobile: { forward: ".usa-menu-btn", backward: ".usa-logo a" },
};

/**
 * Scenario: Tab to the button and press `key`, then press it again.
 * Expected: the first press opens the list, the second closes it, and focus
 * stays on the button.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectKeyTogglesList(page, key) {
  const button = await tabToToggle(page);
  await expectListOpen(button, false);
  for (const open of [true, false]) {
    await page.keyboard.press(key);
    await expectListOpen(button, open);
    await expectFocusOn(page, button, "the Languages button");
  }
}

/**
 * Scenario: open the list with Enter, then Tab until focus leaves the
 * example.
 * Expected: focus visits each link in list order, then lands on the next
 * control after the example, and the list closes.
 */
async function expectTabThroughLinks(page, exit) {
  const button = await openWithKeyboard(page);
  const links = await linksFor(button);
  expect(await links.count(), "Links").toBe(linkNames.length);
  for (const [index, name] of linkNames.entries()) {
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), `link ${index + 1}, ${name}`);
  }
  await page.keyboard.press("Tab");
  await expectFocusOn(page, page.locator(exit.forward), exit.forward);
  await expectListOpen(button, false);
}

/**
 * Scenario: open the list with Enter, Tab to its last link, then Shift+Tab
 * until focus leaves the example.
 * Expected: focus visits each link in reverse order, returns to the button
 * with the list still open, then lands on the control before the example and
 * the list closes.
 */
async function expectShiftTabThroughLinks(page, exit) {
  const button = await openWithKeyboard(page);
  const links = await linksFor(button);
  for (let index = 0; index < linkNames.length; index += 1)
    await page.keyboard.press("Tab");
  await expectFocusOn(page, links.last(), "the last link");
  for (let index = linkNames.length - 2; index >= 0; index -= 1) {
    await page.keyboard.press("Shift+Tab");
    await expectFocusOn(page, links.nth(index), `link ${index + 1}`);
  }
  await page.keyboard.press("Shift+Tab");
  await expectFocusOn(page, button, "the Languages button");
  await expectListOpen(button, true);
  await page.keyboard.press("Shift+Tab");
  await expectFocusOn(page, page.locator(exit.backward), exit.backward);
  await expectListOpen(button, false);
}

/**
 * Scenario: open the list with Enter, Tab to its third link and press
 * Escape.
 * Expected: the list closes and focus returns to the button, not to the
 * page.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectEscapeFromLink(page) {
  const button = await openWithKeyboard(page);
  const links = await linksFor(button);
  for (let index = 0; index < 3; index += 1) await page.keyboard.press("Tab");
  await expectFocusOn(page, links.nth(2), "the third link");
  await page.keyboard.press("Escape");
  await expectListOpen(button, false);
  await expectFocusOn(page, button, "the Languages button");
}

/**
 * Scenario: open the list with Enter and press Escape with focus on the
 * button.
 * Expected: the list closes and focus stays on the button.
 */
async function expectEscapeFromButton(page) {
  const button = await openWithKeyboard(page);
  await page.keyboard.press("Escape");
  await expectListOpen(button, false);
  await expectFocusOn(page, button, "the Languages button");
}

/**
 * Scenario: Tab from the control before the example across the button to the
 * control after it, without pressing anything else.
 * Expected: the list stays closed, focus lands where Tab sends it, and the
 * URL, document focus and window set stay the same. Call
 * observeWindowRequests before the fixture loads.
 */
async function expectFocusChangesNothing(page, exit) {
  const button = toggle(page);
  await expectNoContextChange(page, async () => {
    await tabToToggle(page);
    await expectListOpen(button, false);
    await page.keyboard.press("Tab");
    await expectFocusOn(page, page.locator(exit.forward), exit.forward);
    await expectListOpen(button, false);
  });
}

/**
 * Test-only fixture defect: the button opens its list when it gains focus.
 */
async function openOnFocus(page) {
  await toggle(page).evaluate((button) =>
    button.addEventListener("focus", () => button.click(), { once: true }),
  );
}

/**
 * Test-only fixture defect: an Escape handler that runs first stops the
 * component from seeing the key.
 */
async function swallowEscape(page) {
  await (
    await controlledBy(toggle(page))
  ).evaluate((list) =>
    list.addEventListener("keydown", (event) => {
      if (event.key === "Escape") event.stopPropagation();
    }),
  );
}

/**
 * Scenario: Tab to the default story's Español button and press Enter, then
 * Space.
 * Expected: the button is a tab stop between the sentinels and each key
 * activates it once.
 */
async function expectSpanishButtonActivates(page) {
  const button = toggle(page);
  await button.evaluate((element) => {
    window.activations = 0;
    element.addEventListener("click", () => {
      window.activations += 1;
    });
  });
  await tabToToggle(page);
  await expectFocusOn(page, button, "the Español button");
  for (const [presses, key] of [
    [1, "Enter"],
    [2, "Space"],
  ]) {
    await page.keyboard.press(key);
    expect(
      await page.evaluate(() => window.activations),
      `Activations after ${key}`,
    ).toBe(presses);
  }
  await page.keyboard.press("Tab");
  await expectFocusOn(page, page.locator(after), after);
}

describe("default variant", () => {
  test("[LN-K01] Enter and Space activate the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectSpanishButtonActivates(page);
  });
});

describe("three-or-more variant", () => {
  test("[LN-K02] Enter opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectKeyTogglesList(page, "Enter");
  });

  test("[LN-K03] Space opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectKeyTogglesList(page, "Space");
  });

  test("[LN-K04] Tab visits each link in order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectTabThroughLinks(page, exits.plain);
  });

  test("[LN-K05] Shift+Tab visits each link in reverse order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectShiftTabThroughLinks(page, exits.plain);
  });

  test("[LN-K06] Escape on a link closes the list and returns focus to the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectEscapeFromLink(page);
  });

  test("[LN-K07] Escape on the button closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectEscapeFromButton(page);
  });

  test("[LN-K08] Focus alone opens nothing and moves nothing", async ({
    page,
    openLanguageSelector,
  }) => {
    await observeWindowRequests(page);
    await openLanguageSelector("three-or-more");
    await expectFocusChangesNothing(page, exits.plain);
  });
});

describe("unstyled variant", () => {
  test("[LN-K02] Enter opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectKeyTogglesList(page, "Enter");
  });

  test("[LN-K03] Space opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectKeyTogglesList(page, "Space");
  });

  test("[LN-K04] Tab visits each link in order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectTabThroughLinks(page, exits.plain);
  });

  test("[LN-K05] Shift+Tab visits each link in reverse order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectShiftTabThroughLinks(page, exits.plain);
  });

  test("[LN-K06] Escape on a link closes the list and returns focus to the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectEscapeFromLink(page);
  });
});

describe("in-header variant", () => {
  test("[LN-K02] Enter opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectKeyTogglesList(page, "Enter");
  });

  test("[LN-K02-mobile] Enter opens the mobile list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectKeyTogglesList(page, "Enter");
  });

  test("[LN-K03] Space opens the list and closes it again", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectKeyTogglesList(page, "Space");
  });

  test("[LN-K04] Tab visits each link in order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectTabThroughLinks(page, exits.header);
  });

  test("[LN-K04-mobile] Tab visits each mobile link in order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectTabThroughLinks(page, exits.mobile);
  });

  test("[LN-K05] Shift+Tab visits each link in reverse order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectShiftTabThroughLinks(page, exits.header);
  });

  test("[LN-K05-mobile] Shift+Tab visits each mobile link in reverse order, then leaves and closes the list", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectShiftTabThroughLinks(page, exits.mobile);
  });

  test("[LN-K06] Escape on a link closes the list and returns focus to the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectEscapeFromLink(page);
  });

  test("[LN-K06-mobile] Escape on a mobile link closes the list and returns focus to the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectEscapeFromLink(page);
  });

  test("[LN-K08] Focus alone opens nothing and moves nothing", async ({
    page,
    openLanguageSelector,
  }) => {
    await observeWindowRequests(page);
    await openLanguageSelector("in-header");
    await expectFocusChangesNothing(page, exits.header);
  });

  test("[LN-K08-mobile] Focus alone on the mobile button opens nothing and moves nothing", async ({
    page,
    openLanguageSelector,
  }) => {
    await observeWindowRequests(page);
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectFocusChangesNothing(page, exits.mobile);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more button's own Escape handling is blocked by a
   * handler on the list that stops the key.
   * Expected: the Escape check rejects the list that stays open.
   */
  test(
    "[LN-K06] A list that ignores Escape fails the Escape check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await swallowEscape(page);
      await expect(expectEscapeFromLink(page)).rejects.toThrow(
        /Language list state/,
      );
    },
  );

  /**
   * Scenario: the three-or-more button clicks itself the first time it gains
   * focus.
   * Expected: the change-on-focus check rejects the list that opens once
   * focus reaches the button.
   */
  test(
    "[LN-K08] A list that opens on focus fails the change-on-focus check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await observeWindowRequests(page);
      await openLanguageSelector("three-or-more");
      await openOnFocus(page);
      await expect(
        expectFocusChangesNothing(page, exits.plain),
      ).rejects.toThrow(/Language list state/);
    },
  );
});
