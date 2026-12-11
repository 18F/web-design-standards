import { describe } from "vitest";
import { test, expect } from "#components/usa-header/browser.mjs";
import { focusedDescription, isFocused } from "#support/focus.mjs";
import { layouts } from "#components/usa-header/header.mjs";
import { openSubmenuWithKeyboard } from "#components/usa-header/assertions.mjs";

const focused = (page) => page.locator(":focus");
const pageLink = (page) => page.locator("#page-link");

/**
 * Scenario: open each submenu with Enter and Tab from its button until focus
 * leaves the header, sampling the topmost element at the center of every
 * focused control.
 * Expected: an open submenu or megamenu never covers the focused control.
 */
async function expectFocusedControlsUncovered(page, variant) {
  for (const index of layouts[variant].submenuLinks.keys()) {
    await openSubmenuWithKeyboard(page, index);
    while (!(await isFocused(pageLink(page)))) {
      const covered = await focused(page).evaluate((element) => {
        const box = element.getBoundingClientRect();
        const top = document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        return element.contains(top) ? null : top?.outerHTML.slice(0, 120);
      });
      expect(
        covered,
        `${await focusedDescription(page)} must not be covered`,
      ).toBeNull();
      await page.keyboard.press("Tab");
    }
  }
}

describe("default variant", () => {
  test("[HD-V07] An open submenu never covers the focused control", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectFocusedControlsUncovered(page, "default");
  });
});

describe("megamenu variant", () => {
  test("[HD-V07] An open submenu never covers the focused control", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectFocusedControlsUncovered(page, "megamenu");
  });
});

describe("extended variant", () => {
  test("[HD-V07] An open submenu never covers the focused control", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectFocusedControlsUncovered(page, "extended");
  });
});

describe("extended megamenu variant", () => {
  test("[HD-V07] An open submenu never covers the focused control", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectFocusedControlsUncovered(page, "extended-megamenu");
  });
});
