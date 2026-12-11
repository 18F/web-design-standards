import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import {
  linkNames,
  linksFor,
  mobileViewport,
  openWithKeyboard,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Scenario: open the list with the keyboard, Tab through each link and on
 * past the example, then Shift+Tab back to the button, hit-testing the
 * focused control at each step.
 * Expected: the open list never covers the focused control: the button,
 * each link, the control after the example, and the button again.
 */
async function expectFocusedNeverCovered(page) {
  const button = await openWithKeyboard(page);
  await expectInViewAndUncovered(button);
  const links = await linksFor(button);
  for (const [index, name] of linkNames.entries()) {
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), name);
    await expectInViewAndUncovered(links.nth(index));
  }
  await page.keyboard.press("Tab");
  await expectInViewAndUncovered(page.locator(":focus"));
  await page.keyboard.press("Shift+Tab");
  await expectFocusOn(page, button, "the button");
  await expectInViewAndUncovered(button);
}

describe("three-or-more variant", () => {
  test("[LN-V07] The open list never covers the focused control", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectFocusedNeverCovered(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-V07] The open list never covers the focused control", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectFocusedNeverCovered(page);
  });
});

describe("in-header variant", () => {
  test("[LN-V07] The open list never covers the focused control", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectFocusedNeverCovered(page);
  });

  test("[LN-V07-mobile] The open mobile list never covers the focused control", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectFocusedNeverCovered(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more list is drawn from the top of its item, over
   * the button that opened it.
   * Expected: the uncovered check rejects the covered button once the list
   * opens.
   */
  test(
    "[LN-V07] A list drawn over its button fails the uncovered check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content: ".usa-language__submenu { top: 0 !important; }",
      });
      await expect(expectFocusedNeverCovered(page)).rejects.toThrow(
        /is covered at/,
      );
    },
  );
});
