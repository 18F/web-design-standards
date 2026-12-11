import { describe } from "vitest";
import { test, expect } from "#components/usa-icon/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, isFocused, tabTo } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { galleryIcons } from "#components/usa-icon/fixture.mjs";
import {
  copiedMessages,
  copyButtons,
  filterField,
  iconsMatching,
  shownIconNames,
} from "#components/usa-icon/gallery.mjs";

/**
 * Where keyboard focus is: the name of the tile whose copy button has it, or
 * the focused element's id.
 */
const focusedPlace = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    const tile = element.closest(".icon-example");
    if (tile) return tile.getAttribute("aria-label");
    return element.id ? `#${element.id}` : element.tagName.toLowerCase();
  });

/** Presses `key` `times` times and returns where focus is after each press. */
async function focusAfterEach(page, key, times) {
  const places = [];
  for (let press = 0; press < times; press += 1) {
    await page.keyboard.press(key);
    places.push(await focusedPlace(page));
  }
  return places;
}

/**
 * Scenario: Tab from the control before the gallery to the one after it,
 * then Shift+Tab back.
 * Expected: focus visits the filter field, then every copy button in the
 * order the tiles are shown, and leaves the gallery in both directions.
 */
async function expectTabOrder(page) {
  const tiles = (await galleryIcons()).map(({ name }) => `${name} icon.`);
  const forward = ["#icon-filter", ...tiles, "#after-icon"];
  await page.locator("#before-icon").focus();
  expect(
    await focusAfterEach(page, "Tab", forward.length),
    "Focus after each Tab",
  ).toEqual(forward);
  expect(
    await focusAfterEach(page, "Shift+Tab", forward.length),
    "Focus after each Shift+Tab",
  ).toEqual([...tiles.toReversed(), "#icon-filter", "#before-icon"]);
}

/**
 * Scenario: Tab to the first copy button and press Enter; then Tab to the
 * second, hold Space and release it.
 * Expected: Enter shows the copied message in the first tile; Space changes
 * nothing while held and on release moves the message to the second tile.
 * Focus stays on each button.
 */
async function expectButtonKeysCopy(page) {
  const [first, second] = await galleryIcons();
  const buttons = copyButtons(page);
  await tabTo(page, buttons.first(), { from: "#before-icon", limit: 2 });
  await page.keyboard.press("Enter");
  await nextFrames(page);
  expect(await copiedMessages(page), "Copied messages after Enter").toEqual([
    `${first.name} icon. Copied to clipboard!`,
  ]);
  expect(
    await isFocused(buttons.first()),
    "The first copy button must keep focus after Enter",
  ).toBe(true);
  await page.keyboard.press("Tab");
  expect(
    await isFocused(buttons.nth(1)),
    "The second copy button must have focus after Tab",
  ).toBe(true);
  await page.keyboard.down(" ");
  await nextFrames(page);
  expect(
    await copiedMessages(page),
    "Copied messages while Space is held",
  ).toEqual([`${first.name} icon. Copied to clipboard!`]);
  await page.keyboard.up(" ");
  await nextFrames(page);
  expect(
    await copiedMessages(page),
    "Copied messages after Space is released",
  ).toEqual([`${second.name} icon. Copied to clipboard!`]);
  expect(
    await isFocused(buttons.nth(1)),
    "The second copy button must keep focus after Space",
  ).toBe(true);
}

/**
 * Scenario: Tab to the filter field and type "arrow", then "_upward", then
 * Tab twice. Call observeWindowRequests before the fixture loads.
 * Expected: typing navigates nothing and opens no window; the gallery shows
 * exactly the icons whose name or keywords contain the text, focus stays in
 * the field, and Tab reaches the one shown copy button and then leaves the
 * gallery.
 */
async function expectFilterTyping(page) {
  await tabTo(page, filterField(page), { from: "#before-icon", limit: 1 });
  await expectNoContextChange(page, async () => {
    await page.keyboard.type("arrow");
    await nextFrames(page);
  });
  expect(await shownIconNames(page), "Shown icons after typing arrow").toEqual(
    await iconsMatching("arrow"),
  );
  await expectFocus(page, "icon-filter");
  await page.keyboard.type("_upward");
  await nextFrames(page);
  expect(
    await shownIconNames(page),
    "Shown icons after typing arrow_upward",
  ).toEqual(await iconsMatching("arrow_upward"));
  await expectFocus(page, "icon-filter");
  expect(
    await focusAfterEach(page, "Tab", 2),
    "Focus after each Tab from the filter",
  ).toEqual(["arrow_upward icon.", "#after-icon"]);
}

/**
 * Scenario: Tab onto the filter field, then onto the first copy button. Call
 * observeWindowRequests before the fixture loads.
 * Expected: receiving focus copies nothing, hides no icon, navigates nothing,
 * opens no window and keeps focus where Tab put it.
 */
async function expectFocusChangesNothing(page) {
  await page.locator("#before-icon").focus();
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await nextFrames(page);
    await expectFocus(page, "icon-filter");
    await page.keyboard.press("Tab");
    await nextFrames(page);
    expect(
      await isFocused(copyButtons(page).first()),
      "The first copy button must keep focus after Tab",
    ).toBe(true);
  });
  expect(await copiedMessages(page), "Copied messages after focus").toEqual([]);
  expect(await shownIconNames(page), "Shown icons after focus").toHaveLength(
    243,
  );
}

describe("default variant", () => {
  test("[IC-K01] Tab and Shift+Tab visit the filter and every copy button in order and leave the gallery", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectTabOrder(page);
  });

  test("[IC-K02] Enter and Space on a copy button each show the copied message in its tile", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectButtonKeysCopy(page);
  });

  test("[IC-K03] Typing in the filter shows only the matching icons without navigating or moving focus", async ({
    page,
    openIcon,
  }) => {
    await observeWindowRequests(page);
    await openIcon("default");
    await expectFilterTyping(page);
  });

  test("[IC-K04] Focusing the filter or a copy button copies, filters and navigates nothing", async ({
    page,
    openIcon,
  }) => {
    await observeWindowRequests(page);
    await openIcon("default");
    await expectFocusChangesNothing(page);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the first copy button gets `tabindex="-1"`.
   * Expected: the focus order check finds Tab skipping the first tile.
   */
  test(
    "[IC-K01] A copy button left out of the Tab order fails the focus order check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await copyButtons(page)
        .first()
        .evaluate((button) => button.setAttribute("tabindex", "-1"));
      await expect(expectTabOrder(page)).rejects.toThrow(
        /Focus after each Tab/,
      );
    },
  );

  /**
   * Scenario: the first copy button loses its `onclick` handler.
   * Expected: the copy key check finds no message after Enter.
   */
  test(
    "[IC-K02] A copy button without its click handler fails the copy key check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await copyButtons(page)
        .first()
        .evaluate((button) => button.removeAttribute("onclick"));
      await expect(expectButtonKeysCopy(page)).rejects.toThrow(
        /Copied messages after Enter/,
      );
    },
  );

  /**
   * Scenario: the filter field loses its `onkeyup` handler.
   * Expected: the filter check finds every icon still shown after typing.
   */
  test(
    "[IC-K03] A filter field without its keyup handler fails the filter check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await observeWindowRequests(page);
      await openIcon("default");
      await filterField(page).evaluate((input) =>
        input.removeAttribute("onkeyup"),
      );
      await expect(expectFilterTyping(page)).rejects.toThrow(
        /Shown icons after typing arrow/,
      );
    },
  );

  /**
   * Scenario: a focus handler on the first copy button copies its icon.
   * Expected: the context check finds the copied message after focus.
   */
  test(
    "[IC-K04] A copy on focus fails the context check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await observeWindowRequests(page);
      await openIcon("default");
      await copyButtons(page)
        .first()
        .evaluate((button) =>
          button.addEventListener("focus", () => window.copyHTML(button), {
            once: true,
          }),
        );
      await expect(expectFocusChangesNothing(page)).rejects.toThrow(
        /Copied messages after focus/,
      );
    },
  );
});
