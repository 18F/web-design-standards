import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  expectEachTextContrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  expectTextContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { expectFocusedRingContrast } from "#components/usa-language-selector/paint.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import {
  expectListOpen,
  linkNames,
  linksFor,
  mobileViewport,
  openWithKeyboard,
  tabToToggle,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Tabs to the button and runs `visit` there, then opens the list with Enter
 * and Tabs through each link, running `visit` on each. `visit` gets the
 * unfocused screenshot taken just before focus arrived.
 */
async function walkFocus(page, visit) {
  const button = toggle(page);
  await tabToToggle(page);
  await page.keyboard.press("Shift+Tab");
  let before = await unfocusedShot(page);
  await page.keyboard.press("Tab");
  await expectFocusOn(page, button, "the button");
  await visit(before);
  if (!(await button.getAttribute("aria-controls"))) return 1;
  await page.keyboard.press("Enter");
  await expectListOpen(button, true);
  await fontsSettled(page);
  const links = await linksFor(button);
  for (const [index, name] of linkNames.entries()) {
    before = await unfocusedShot(page);
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), name);
    await visit(before);
  }
  return 1 + linkNames.length;
}

/**
 * Scenario: Tab onto the button, open the list with Enter and Tab through
 * each link, comparing each step with a screenshot taken before focus moved.
 * Expected: focus paints a ring on all four sides of the button and of each
 * link.
 */
async function expectFocusRingEverywhere(page, count) {
  const visited = await walkFocus(page, (before) =>
    expectFocusPaintedOnFocused(page, before),
  );
  expect(visited, "Focused controls").toBe(count);
}

/**
 * Scenario: Tab onto the button and sample every color just inside and just
 * outside its focus ring.
 * Expected: the ring contrasts at least 3:1 with each: the gap around the
 * button and the page beyond it.
 */
async function expectButtonRingContrast(page) {
  await tabToToggle(page);
  await expectFocusedRingContrast(page);
}

/**
 * Scenario: open the list with the keyboard and Tab through each link,
 * sampling the surface just inside and just outside each side of its focus
 * ring.
 * Expected: the ring contrasts at least 3:1 with both: the dark list inside
 * it and the list or page around it.
 */
async function expectLinkRingContrast(page) {
  const button = await openWithKeyboard(page);
  const links = await linksFor(button);
  for (const [index, name] of linkNames.entries()) {
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), name);
    await expectFocusRingContrastOnFocused(page);
  }
}

/**
 * Scenario: read the button's text idle and hovered, then open the list and
 * read each link idle and hovered.
 * Expected: all text is at least 4.5:1 against its background.
 */
async function expectTextContrastInEachState(page) {
  const button = toggle(page);
  await expectTextContrast(button);
  await button.hover();
  await expectTextContrast(button, { state: "hovered" });
  if (!(await button.getAttribute("aria-controls"))) return;
  await button.click();
  await expectListOpen(button, true);
  await fontsSettled(page);
  const links = await linksFor(button);
  await expectEachTextContrast(links, { minimumCount: linkNames.length });
  for (const link of await links.all()) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
}

/**
 * Scenario: screenshot the unstyled button idle, hovered and focused with the
 * keyboard.
 * Expected: an underline runs across its label in each state, so it does not
 * rely on color alone to read as a control.
 */
async function expectUnderlinedInEachState(page) {
  const button = toggle(page);
  await expectUnderlinePainted(page, button, "Languages idle");
  await button.hover();
  await expectUnderlinePainted(page, button, "Languages hovered");
  await page.mouse.move(0, 0);
  await tabToToggle(page);
  await expectUnderlinePainted(page, button, "Languages focused");
}

describe("default variant", () => {
  test("[LN-V01] Keyboard focus paints a ring on the button", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectFocusRingEverywhere(page, 1);
  });

  test("[LN-V02] The button's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectButtonRingContrast(page);
  });

  test("[LN-V04] Button text contrasts with its background, idle and hovered", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectTextContrastInEachState(page);
  });
});

describe("three-or-more variant", () => {
  test("[LN-V01] Keyboard focus paints a ring on the button and each link", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectFocusRingEverywhere(page, 9);
  });

  test("[LN-V02] The button's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectButtonRingContrast(page);
  });

  test("[LN-V03] Each link's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectLinkRingContrast(page);
  });

  test("[LN-V04] Button and link text contrasts with its background, idle and hovered", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectTextContrastInEachState(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-V01] Keyboard focus paints a ring on the button and each link", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectFocusRingEverywhere(page, 9);
  });

  test("[LN-V02] The button's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectButtonRingContrast(page);
  });

  test("[LN-V03] Each link's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectLinkRingContrast(page);
  });

  test("[LN-V04] Button and link text contrasts with its background, idle and hovered", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectTextContrastInEachState(page);
  });

  test("[LN-V05] The unstyled button is underlined idle, hovered and focused", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectUnderlinedInEachState(page);
  });
});

describe("in-header variant", () => {
  test("[LN-V01] Keyboard focus paints a ring on the button and each link", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectFocusRingEverywhere(page, 9);
  });

  test("[LN-V01-mobile] Keyboard focus paints a ring on the mobile button and each link", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectFocusRingEverywhere(page, 9);
  });

  test("[LN-V02] The button's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectButtonRingContrast(page);
  });

  test("[LN-V03] Each link's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectLinkRingContrast(page);
  });

  test("[LN-V02-mobile] The mobile button's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectButtonRingContrast(page);
  });

  test("[LN-V03-mobile] Each mobile link's focus ring contrasts with its surroundings", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectLinkRingContrast(page);
  });

  test("[LN-V04] Button and link text contrasts with its background, idle and hovered", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectTextContrastInEachState(page);
  });

  test("[LN-V04-mobile] Mobile button and link text contrasts with its background, idle and hovered", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectTextContrastInEachState(page);
  });

  test("[LN-V05-mobile] The unstyled mobile button is underlined idle, hovered and focused", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectUnderlinedInEachState(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: every outline in the three-or-more example is removed.
   * Expected: the focus ring check rejects the unpainted button.
   */
  test(
    "[LN-V01] A control without an outline fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content: ".usa-language-container :focus { outline: none !important; }",
      });
      await expect(expectFocusRingEverywhere(page, 9)).rejects.toThrow(
        /Outline style on button "Languages"/,
      );
    },
  );

  /**
   * Scenario: the three-or-more button's focus ring turns white, the color
   * of the page around it.
   * Expected: the ring contrast check rejects the white ring.
   */
  test(
    "[LN-V02] A ring in the page's color fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content:
          ".usa-language-container button:focus { outline-color: #fefefe !important; }",
      });
      await expect(expectButtonRingContrast(page)).rejects.toThrow(
        /"Languages": .*Keyboard focus must paint visible pixels|must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: the three-or-more links' focus rings take a mid blue close to
   * the list's dark blue.
   * Expected: the link ring contrast check rejects the first link's ring.
   */
  test(
    "[LN-V03] A link ring close to the list's color fails the link ring contrast check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content:
          ".usa-language__submenu a:focus { outline-color: #1a4480 !important; }",
      });
      await expect(expectLinkRingContrast(page)).rejects.toThrow(
        /Focus ring contrast with the color/,
      );
    },
  );

  /**
   * Scenario: the three-or-more links take a mid blue close to the list's
   * dark blue.
   * Expected: the text contrast check rejects the first link.
   */
  test(
    "[LN-V04] Link text close to the list's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page.addStyleTag({
        content: ".usa-language__submenu a { color: #2378c3 !important; }",
      });
      await expect(expectTextContrastInEachState(page)).rejects.toThrow(
        /"العربية .* must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the unstyled button's underline is removed.
   * Expected: the underline check rejects the idle button.
   */
  test(
    "[LN-V05] An unstyled button without an underline fails the underline check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("unstyled");
      await page.addStyleTag({
        content:
          ".usa-language-container button { text-decoration: none !important; }",
      });
      await expect(expectUnderlinedInEachState(page)).rejects.toThrow(
        /Languages idle must paint an underline/,
      );
    },
  );
});
