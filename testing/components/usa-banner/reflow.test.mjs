import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { addPageStyle } from "#support/pixels.mjs";
import {
  expectGuidanceOpen,
  toggle,
} from "#components/usa-banner/assertions.mjs";
import { expectBannerFits } from "#components/usa-banner/fit.mjs";

/**
 * Scenario: check the banner's text with the guidance closed, then open it
 * with a click and check again.
 * Expected: in both states every label is painted, unclipped and inside the
 * viewport, no two overlap, and the page does not scroll horizontally.
 */
async function expectFitsClosedAndOpen(page) {
  await expectBannerFits(page);
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  await expectBannerFits(page);
}

/**
 * Scenario: apply the text spacing overrides (line, paragraph, letter and
 * word spacing) to the page, and to a web component's shadow root, where
 * they apply to its host's content, then check the banner closed and open.
 * Expected: the header, the button's label and the guidance keep their text
 * readable, unclipped and apart, without horizontal scrolling.
 */
async function expectTextSpacingFits(page) {
  await addPageStyle(
    page,
    `${textSpacingCss("body")} ${textSpacingCss(":host")}`,
  );
  await expectFitsClosedAndOpen(page);
}

describe("default variant", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectTextSpacingFits(page);
  });

  test("[BN-R01-mobile] Text spacing keeps the mobile banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectFitsClosedAndOpen(page);
  });
});

describe("default-spanish variant", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R01-mobile] Text spacing keeps the mobile banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default-spanish");
    await expectFitsClosedAndOpen(page);
  });
});

describe("mil variant", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("mil");
    await expectFitsClosedAndOpen(page);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R01-mobile] Text spacing keeps the mobile banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("mil-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("mil-spanish");
    await expectFitsClosedAndOpen(page);
  });
});

describe("consumer web component example", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectTextSpacingFits(page);
  });

  test("[BN-R01-mobile] Text spacing keeps the mobile banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectFitsClosedAndOpen(page);
  });
});

describe("consumer Spanish web component example", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R01-mobile] Text spacing keeps the mobile banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component-spanish");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component-spanish");
    await expectFitsClosedAndOpen(page);
  });
});

describe("consumer mil web component example", () => {
  test("[BN-R01] Text spacing keeps the banner text readable, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectTextSpacingFits(page);
  });

  test("[BN-R02] The banner fits at 320px, closed and open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component-mil");
    await expectFitsClosedAndOpen(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's guidance paragraphs keep a fixed 20px
   * height with hidden overflow, then the text spacing check runs.
   * Expected: the text spacing check rejects the clipped guidance text.
   */
  test(
    "[BN-R01] A clipped guidance paragraph fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__content p { height: 20px !important; overflow: hidden !important; }",
      });
      await expect(expectTextSpacingFits(page)).rejects.toThrow(
        /Text is clipped by P: Official websites use \.gov/,
      );
    },
  );

  /**
   * Scenario: at 320px, the default story's guidance is 400px wide.
   * Expected: the reflow check rejects the guidance text that runs past the
   * viewport's edge.
   */
  test(
    "[BN-R02] Guidance wider than the viewport fails the reflow check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__content { width: 400px !important; max-width: none !important; }",
      });
      await expect(expectFitsClosedAndOpen(page)).rejects.toThrow(
        /Text is clipped by BODY: website belongs to an official government/,
      );
    },
  );

  /**
   * Scenario: at 320px, the default story's header text is 120px wide and
   * cannot wrap.
   * Expected: the reflow check rejects the header text that runs past its
   * own box.
   */
  test(
    "[BN-R02] Header text that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__header-text { width: 120px !important; white-space: nowrap !important; }",
      });
      await expect(expectFitsClosedAndOpen(page)).rejects.toThrow(
        /An official website of the United States government text run 1 runs wider than the label/,
      );
    },
  );

  /**
   * Scenario: at 320px, the default story's flag image is fixed over the
   * whole viewport, above the transparent button.
   * Expected: the reflow check rejects the covered header text, since only
   * the button may lie over it.
   */
  test(
    "[BN-R02] A box over the header text fails the reflow check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__header-flag { position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important; z-index: 3 !important; }",
      });
      await expect(expectFitsClosedAndOpen(page)).rejects.toThrow(
        /An official website of the United States government is covered/,
      );
    },
  );
});
