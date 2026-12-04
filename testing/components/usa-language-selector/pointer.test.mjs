import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  countLinkClicks,
  expectListOpen,
  linkNames,
  linksFor,
  mobileViewport,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Scenario: press the mouse on the closed button, then release it on the
 * button or away from it.
 * Expected: the press alone changes nothing; release on the button opens the
 * list; release away from it leaves the list closed.
 */
async function expectReleaseDecides(page, outside) {
  const button = toggle(page);
  await expectListOpen(button, false);
  await pressAndRelease(page, button, outside, () =>
    expectListOpen(button, false),
  );
  await expectListOpen(button, !outside);
}

/**
 * Scenario: open the list, press the mouse on its second link, then release
 * it away from the link.
 * Expected: neither the press nor the release activates the link. The list
 * stays open while the mouse is down.
 */
async function expectLinkReleaseAwayCancels(page) {
  const button = toggle(page);
  await button.click();
  await fontsSettled(page);
  const links = await linksFor(button);
  await countLinkClicks(links);
  await pressAndRelease(page, links.nth(1), true, async () => {
    expect(
      await page.evaluate(() => window.linkClicks),
      "Link clicks while pressed",
    ).toEqual(linkNames.map(() => 0));
    await expectListOpen(button, true);
  });
  expect(
    await page.evaluate(() => window.linkClicks),
    "Link clicks after release away",
  ).toEqual(linkNames.map(() => 0));
}

/**
 * Scenario: measure the button, then open the list and measure each link,
 * and hit-test each center and area.
 * Expected: the pointer reaches every target at its center, and every target
 * holds an uncovered 24 by 24px square or is spaced from its neighbors.
 */
async function expectTargetsMeetMinimum(page) {
  const button = toggle(page);
  await expectTargetSizeMinimum(button);
  await button.click();
  await fontsSettled(page);
  const targets = await expectTargetSizeMinimum(await linksFor(button));
  expect(targets, "Link targets").toHaveLength(linkNames.length);
}

/**
 * Scenario: open the list and compare the accessible name of the visible
 * button and of each link with the text it shows.
 * Expected: each name contains the visible text.
 */
async function expectVisibleTextInNames(page) {
  await toggle(page).click();
  const controls = page
    .locator(".usa-language-container")
    .locator("button, a")
    .filter({ visible: true });
  expect(await controls.count(), "Visible buttons and links").toBe(
    linkNames.length + 1,
  );
  await expectLabelsInNames(page, { fields: [], buttons: controls });
}

describe("default variant", () => {
  test("[LN-P03] The button is at least 24px or spaced apart", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectTargetSizeMinimum(toggle(page));
  });
});

describe("three-or-more variant", () => {
  test("[LN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectReleaseDecides(page, false);
  });

  test("[LN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectReleaseDecides(page, true);
  });

  test("[LN-P02] A mouse release away from a link activates nothing", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectLinkReleaseAwayCancels(page);
  });

  test("[LN-P03] The button and each link are at least 24px or spaced apart", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectTargetsMeetMinimum(page);
  });

  test("[LN-P04] Each button and link name contains its visible text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectVisibleTextInNames(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectReleaseDecides(page, false);
  });

  test("[LN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectReleaseDecides(page, true);
  });

  test("[LN-P03] The button and each link are at least 24px or spaced apart", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectTargetsMeetMinimum(page);
  });

  test("[LN-P04] Each button and link name contains its visible text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectVisibleTextInNames(page);
  });
});

describe("in-header variant", () => {
  test("[LN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectReleaseDecides(page, false);
  });

  test("[LN-P01-mobile] A mouse press opens nothing until release on the mobile button", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectReleaseDecides(page, false);
  });

  test("[LN-P02] A mouse release away from a link activates nothing", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectLinkReleaseAwayCancels(page);
  });

  test("[LN-P03] The button and each link are at least 24px or spaced apart", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectTargetsMeetMinimum(page);
  });

  test("[LN-P03-mobile] The mobile button and each link are at least 24px or spaced apart", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectTargetsMeetMinimum(page);
  });

  test("[LN-P04] Each button and link name contains its visible text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectVisibleTextInNames(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more button opens its list on mousedown.
   * Expected: the release check rejects the list that opens while the mouse
   * is still down.
   */
  test(
    "[LN-P01] A list that opens on mousedown fails the release check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await toggle(page).evaluate((button) =>
        button.addEventListener("mousedown", () => button.click(), {
          once: true,
        }),
      );
      await expect(expectReleaseDecides(page, true)).rejects.toThrow(
        /Language list state/,
      );
    },
  );

  /**
   * Scenario: the three-or-more list's second link clicks itself on
   * mousedown.
   * Expected: the link release check rejects the click counted while the
   * mouse is down.
   */
  test(
    "[LN-P02] A link that activates on mousedown fails the link release check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page
        .locator("#language-options a")
        .nth(1)
        .evaluate((link) =>
          link.addEventListener("mousedown", () => link.click(), {
            once: true,
          }),
        );
      await expect(expectLinkReleaseAwayCancels(page)).rejects.toThrow(
        /Link clicks while pressed/,
      );
    },
  );

  /**
   * Scenario: shrink the three-or-more links' padding, font size and line
   * height so each is under 24px tall and touches the next.
   * Expected: the target size check rejects the first link.
   */
  test(
    "[LN-P03] An undersized link fails the target size check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content:
          ".usa-language__submenu-item { border: 0 !important; } .usa-language__submenu a { padding: 0 !important; font-size: 10px !important; line-height: 1 !important; }",
      });
      await expect(expectTargetsMeetMinimum(page)).rejects.toThrow(/العربية/);
    },
  );

  /**
   * Scenario: the three-or-more button gets aria-label "Choose".
   * Expected: the label check rejects the name that lacks "Languages".
   */
  test(
    "[LN-P04] A button name without its visible text fails the label check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-label", "Choose"),
      );
      await expect(expectVisibleTextInNames(page)).rejects.toThrow(
        /"Choose" lacks "Languages"/,
      );
    },
  );
});
