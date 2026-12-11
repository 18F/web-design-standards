import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-banner/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import {
  after,
  expectGuidanceOpen,
  tabToToggle,
} from "#components/usa-banner/assertions.mjs";
import { expectBannerFits } from "#components/usa-banner/fit.mjs";
import {
  expectActualZoom,
  openZoomedBanner,
} from "#components/usa-banner/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Tab to the button and check the banner fits, open the guidance with Enter
 * and check again, then Tab on to the control after the banner.
 */
async function exerciseAtZoom(page) {
  const button = await tabToToggle(page);
  await expectBannerFits(page);
  await page.keyboard.press("Enter");
  await expectGuidanceOpen(button, true);
  await expectBannerFits(page);
  await page.keyboard.press("Tab");
  await expectFocusOn(page, page.locator(after), after);
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtZoom(variant, factors) {
  for (const factor of factors) {
    const zoomed = await openZoomedBanner(server.url, { variant, factor });
    try {
      const current = await expectActualZoom(zoomed, factor);
      if (factor === 4)
        expect(current.width, "Zoomed viewport width").toBe(320);
      await exerciseAtZoom(zoomed.page);
      await expectActualZoom(zoomed, factor);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("default", [4]);
  });
});

describe("default-spanish variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default-spanish", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("default-spanish", [4]);
  });
});

describe("mil variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("mil", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("mil", [4]);
  });
});

describe("mil-spanish variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("mil-spanish", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("mil-spanish", [4]);
  });
});

describe("consumer web component example", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("web-component", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("web-component", [4]);
  });
});

describe("consumer Spanish web component example", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("web-component-spanish", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("web-component-spanish", [4]);
  });
});

describe("consumer mil web component example", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z01] The banner fits and works by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("web-component-mil", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the banner fits without clipping or horizontal scrolling,
   * closed and open, and the keyboard opens the guidance and moves on.
   */
  test("[BN-Z02] The banner fits and works by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("web-component-mil", [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 400% zoom, the default story's guidance keeps a 400px
   * width.
   * Expected: the fit check rejects the guidance text that runs past the
   * 320px viewport.
   */
  test(
    "[BN-Z02] Guidance wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      const zoomed = await openZoomedBanner(server.url, {
        variant: "default",
        factor: 4,
      });
      try {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content:
            ".usa-banner__content { width: 400px !important; max-width: none !important; }",
        });
        await expect(exerciseAtZoom(zoomed.page)).rejects.toThrow(
          /Text is clipped by BODY: website belongs to an official government/,
        );
      } finally {
        await zoomed.close();
      }
    },
  );
});
