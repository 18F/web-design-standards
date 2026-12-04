import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import {
  mobileViewport,
  openWithKeyboard,
} from "#components/usa-language-selector/assertions.mjs";

/** The button a viewport shows, for each example. */
const buttons = {
  list: "#language-selector-example [aria-controls=language-options]",
  mobile: "#language-selector-example [aria-controls=language-options-mobile]",
};

/**
 * Chromium's accessibility tree, which screen readers read, holds the button
 * as a button with `expanded` as its expanded state.
 */
async function expectTreeButton(page, selector, expanded) {
  expect(await axProperties(page, selector)).toMatchObject({
    ignored: false,
    role: "button",
    expanded,
  });
}

/** Enter changes the expanded state in the accessibility tree. */
async function expectTreeFollowsKeys(page, selector) {
  await expectTreeButton(page, selector, false);
  await openWithKeyboard(page);
  await expectTreeButton(page, selector, true);
}

describe("three-or-more variant", () => {
  test("[LN-S08] The accessibility tree exposes the button's expanded state before and after Enter", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectTreeFollowsKeys(page, buttons.list);
  });
});

describe("unstyled variant", () => {
  test("[LN-S08] The accessibility tree exposes the button's expanded state before and after Enter", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectTreeFollowsKeys(page, buttons.list);
  });
});

describe("in-header variant", () => {
  test("[LN-S08] The accessibility tree exposes the button's expanded state before and after Enter", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectTreeFollowsKeys(page, buttons.list);
  });

  test("[LN-S08-mobile] The accessibility tree exposes the mobile button's expanded state before and after Enter", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectTreeFollowsKeys(page, buttons.mobile);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more button is marked aria-hidden, so Chromium
   * leaves it out of the accessibility tree.
   * Expected: the tree exposure check rejects the ignored button.
   */
  test(
    "[LN-S08] A button hidden from the accessibility tree fails the tree exposure check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page
        .locator(buttons.list)
        .evaluate((element) => element.setAttribute("aria-hidden", "true"));
      await expect(expectTreeButton(page, buttons.list, false)).rejects.toThrow(
        /expected \{ ignored: true/,
      );
    },
  );
});
