import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-language-selector/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import {
  expectListOpen,
  linkNames,
  linksFor,
  tabToToggle,
} from "#components/usa-language-selector/assertions.mjs";
import { expectSelectorFits } from "#components/usa-language-selector/fit.mjs";
import {
  expectActualZoom,
  openZoomedLanguageSelector,
} from "#components/usa-language-selector/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Tab to the visible button and check it fits. For a list story, open the
 * list with Enter, check it fits, Tab through every link, then close it with
 * Escape, which returns focus to the button.
 */
async function exerciseAtZoom(page, variant) {
  const button = await tabToToggle(page);
  if (variant === "default") {
    await expectSelectorFits(page, variant);
    return;
  }
  await page.keyboard.press("Enter");
  await expectListOpen(button, true);
  await expectSelectorFits(page, variant);
  const links = await linksFor(button);
  for (const [index, name] of linkNames.entries()) {
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), name);
  }
  await page.keyboard.press("Escape");
  await expectListOpen(button, false);
  await expectFocusOn(page, button, "the button after Escape");
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtZoom(variant, factors) {
  for (const factor of factors) {
    const zoomed = await openZoomedLanguageSelector(server.url, {
      variant,
      factor,
    });
    try {
      const current = await expectActualZoom(zoomed, factor);
      if (factor === 4)
        expect(current.width, "Zoomed viewport width").toBe(320);
      await exerciseAtZoom(zoomed.page, variant);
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
   * Expected: the button fits without clipping or horizontal scrolling and
   * takes keyboard focus.
   */
  test("[LN-Z01] The button fits and takes focus from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the button fits without clipping or horizontal scrolling and
   * takes keyboard focus.
   */
  test("[LN-Z02] The button fits and takes focus at 400% zoom", async () => {
    await expectUsableAtZoom("default", [4]);
  });
});

describe("three-or-more variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 125%, 150%, 175% and 200%.
   * Expected: the button and open list fit without clipping or horizontal
   * scrolling, and the keyboard opens the list, reaches every link and closes
   * it.
   */
  test("[LN-Z01] The button and open list fit and work by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("three-or-more", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the button and open list fit without clipping or horizontal
   * scrolling, and the keyboard opens the list, reaches every link and closes
   * it.
   */
  test("[LN-Z02] The button and open list fit and work by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("three-or-more", [4]);
  });
});

describe("unstyled variant", () => {
  test("[LN-Z01] The button and open list fit and work by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("unstyled", resizeFactors);
  });

  test("[LN-Z02] The button and open list fit and work by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("unstyled", [4]);
  });
});

describe("in-header variant", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom from 125% to 200%. At 125% the
   * 1024px viewport shows the desktop copy; from 150% the mobile copy.
   * Expected: the visible button and its open list fit, and the keyboard
   * opens the list, reaches every link and closes it.
   */
  test("[LN-Z01] The button and open list fit and work by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("in-header", resizeFactors);
  });

  test("[LN-Z02] The mobile button and open list fit and work by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("in-header", [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 400% zoom, the three-or-more list keeps a 400px width.
   * Expected: the fit check rejects the list running past the 320px
   * viewport.
   */
  test(
    "[LN-Z02] A list wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      const zoomed = await openZoomedLanguageSelector(server.url, {
        variant: "three-or-more",
        factor: 4,
      });
      try {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content: ".usa-language__submenu { width: 400px !important; }",
        });
        await expect(
          exerciseAtZoom(zoomed.page, "three-or-more"),
        ).rejects.toThrow(/Text is clipped by BODY: العربية/);
      } finally {
        await zoomed.close();
      }
    },
  );
});
