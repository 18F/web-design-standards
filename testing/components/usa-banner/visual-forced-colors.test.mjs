import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { addPageStyle } from "#support/pixels.mjs";
import {
  expectForcedColorsKeepClosedBanner,
  expectForcedColorsKeepClosedFocus,
  expectForcedColorsKeepOpenBanner,
} from "#components/usa-banner/paint.mjs";

/** The fix the close icon lacks: the forced-colors fill its chevrons have. */
const closeIconForcedFill =
  '@media (forced-colors: active) { .usa-banner__button[aria-expanded="true"]::after { background-color: ButtonText !important; } }';

/**
 * The fill the web component's own styles take from its closed chevron: the
 * forced-colors fill the compiled banner styles give it.
 */
const chevronForcedFill =
  "@media (forced-colors: active) { .usa-banner__button::after { background-color: ButtonText !important; } }";

/**
 * Scenario: emulate forced colors on each story, read the closed banner, Tab
 * to its button, then open the guidance.
 * Expected: text stays at least 4.5:1, the action text keeps its underline,
 * every icon keeps 3:1 against what is behind it and focus paints a ring.
 */
describe("forced colors", { tags: ["WEBKIT-FORCED-COLORS"] }, () => {
  describe("default variant", () => {
    test("[BN-V06] Forced colors keep the closed banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V06-mobile] Forced colors keep the closed mobile banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V07] Forced colors keep the open banner's guidance and icons visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default");
      await expectForcedColorsKeepOpenBanner(page);
    });

    /**
     * Scenario: emulate forced colors on a 320px wide screen and open the
     * default story's guidance with the keyboard.
     * Expected: the open button's close icon, its only visible content once
     * the header action hides, keeps 3:1 against the page.
     */
    test(
      "[BN-V07-mobile] Forced colors keep the open mobile banner's guidance and icons visible",
      { tags: ["BN-CLOSE-ICON-FORCED-COLORS"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await page.setViewportSize(narrowViewport);
        await openBanner("default");
        await expectForcedColorsKeepOpenBanner(page);
      },
    );

    test("[BN-V08] Forced colors keep a focus ring on the closed banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default");
      await expectForcedColorsKeepClosedFocus(page);
    });

    test("[BN-V08-mobile] Forced colors keep a focus ring on the closed mobile banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await expectForcedColorsKeepClosedFocus(page);
    });
  });

  describe("default-spanish variant", () => {
    test("[BN-V06] Forced colors keep the closed banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default-spanish");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V07] Forced colors keep the open banner's guidance and icons visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default-spanish");
      await expectForcedColorsKeepOpenBanner(page);
    });

    test("[BN-V08] Forced colors keep a focus ring on the closed banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("default-spanish");
      await expectForcedColorsKeepClosedFocus(page);
    });
  });

  describe("mil variant", () => {
    test("[BN-V06] Forced colors keep the closed banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V07] Forced colors keep the open banner's guidance and icons visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil");
      await expectForcedColorsKeepOpenBanner(page);
    });

    test("[BN-V08] Forced colors keep a focus ring on the closed banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil");
      await expectForcedColorsKeepClosedFocus(page);
    });
  });

  describe("mil-spanish variant", () => {
    test("[BN-V06] Forced colors keep the closed banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil-spanish");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V07] Forced colors keep the open banner's guidance and icons visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil-spanish");
      await expectForcedColorsKeepOpenBanner(page);
    });

    test("[BN-V08] Forced colors keep a focus ring on the closed banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("mil-spanish");
      await expectForcedColorsKeepClosedFocus(page);
    });
  });

  describe("consumer web component example", () => {
    /**
     * Scenario: emulate forced colors on the web component at desktop width
     * and read the closed banner.
     * Expected: the button's chevron, beside its action text, keeps 3:1
     * against the page, as the text does.
     */
    test(
      "[BN-V06] Forced colors keep the closed banner's text and chevron visible",
      { tags: ["BN-WEB-COMPONENT-CHEVRON-FORCED-COLORS"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openBanner("web-component");
        await expectForcedColorsKeepClosedBanner(page);
      },
    );

    test("[BN-V06-mobile] Forced colors keep the closed mobile banner's text and chevron visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openBanner("web-component");
      await expectForcedColorsKeepClosedBanner(page);
    });

    test("[BN-V07] Forced colors keep the open banner's guidance and icons visible", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("web-component");
      await expectForcedColorsKeepOpenBanner(page);
    });

    /**
     * Scenario: emulate forced colors on a 320px wide screen and open the
     * web component's guidance with the keyboard.
     * Expected: the open button's close icon, its only visible content once
     * the header action hides, keeps 3:1 against the page.
     */
    test(
      "[BN-V07-mobile] Forced colors keep the open mobile banner's guidance and icons visible",
      { tags: ["BN-CLOSE-ICON-FORCED-COLORS"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await page.setViewportSize(narrowViewport);
        await openBanner("web-component");
        await expectForcedColorsKeepOpenBanner(page);
      },
    );

    test("[BN-V08] Forced colors keep a focus ring on the closed banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBanner("web-component");
      await expectForcedColorsKeepClosedFocus(page);
    });

    test("[BN-V08-mobile] Forced colors keep a focus ring on the closed mobile banner's button", async ({
      page,
      openBanner,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await page.setViewportSize(narrowViewport);
      await openBanner("web-component");
      await expectForcedColorsKeepClosedFocus(page);
    });
  });

  describe("negative controls", () => {
    /**
     * Scenario: emulate forced colors and remove every outline in the
     * default story's banner.
     * Expected: the forced colors focus check rejects the unpainted button
     * ring.
     */
    test(
      "[BN-V08] A button without an outline fails the forced colors focus check",
      { tags: ["control"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openBanner("default");
        await page.addStyleTag({
          content: ".usa-banner :focus { outline: none !important; }",
        });
        await expect(expectForcedColorsKeepClosedFocus(page)).rejects.toThrow(
          /Outline style on button "Here’s how you know"/,
        );
      },
    );

    /**
     * Scenario: emulate forced colors and make the default story's lock icon
     * fully transparent.
     * Expected: the forced colors check rejects the lock that is not
     * painted.
     */
    test(
      "[BN-V07] An invisible lock icon fails the forced colors check",
      { tags: ["control"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openBanner("default");
        await page.addStyleTag({
          content: ".usa-banner__lock-image { opacity: 0 !important; }",
        });
        await expect(expectForcedColorsKeepOpenBanner(page)).rejects.toThrow(
          /Lock icon must be painted/,
        );
      },
    );
  });

  describe("positive controls", () => {
    /**
     * Scenario: emulate forced colors on a 320px wide screen and give the
     * default story's close icon the ButtonText fill its chevrons get.
     * Expected: the forced colors check accepts the open banner, so its
     * failure on the shipped close icon is the missing fill.
     */
    test(
      "[BN-V07-mobile] A close icon filled with ButtonText passes the forced colors check",
      { tags: ["control"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await page.setViewportSize(narrowViewport);
        await openBanner("default");
        await page.addStyleTag({ content: closeIconForcedFill });
        await expectForcedColorsKeepOpenBanner(page);
      },
    );

    /**
     * Scenario: emulate forced colors on the web component at desktop width
     * and give its closed chevron, inside the shadow root, the ButtonText
     * fill the compiled banner styles set.
     * Expected: the forced colors check accepts the closed banner, so its
     * failure on the shipped chevron is the overridden fill.
     */
    test(
      "[BN-V06] A web component chevron filled with ButtonText passes the forced colors check",
      { tags: ["control"] },
      async ({ page, openBanner }) => {
        await page.emulateMedia({ forcedColors: "active" });
        await openBanner("web-component");
        await addPageStyle(page, chevronForcedFill);
        await expectForcedColorsKeepClosedBanner(page);
      },
    );
  });
});
