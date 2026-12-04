import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectInsideViewport } from "#support/layout.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectEachTooltipFits } from "#components/usa-tooltip/assertions.mjs";
import { expectShown, shipped } from "#components/usa-tooltip/tooltips.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedTooltip,
} from "#components/usa-tooltip/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * The no-wrapper story repeats the default story's button and link
 * triggers, so it does not run here.
 * Scenario: fresh-profile Chromium tab zoom at each factor in turn, then Tab
 * onto each trigger and press Escape on the last.
 * Expected: every trigger lies inside the viewport, each tooltip shows
 * beside its trigger without widening the page, spilling its text or
 * covering the trigger, and Escape still hides it.
 */
async function expectUsableAtEachZoom(variant, factors) {
  for (const factor of factors) {
    const browser = await openZoomedTooltip(server.url, { variant, factor });
    try {
      const { page } = browser;
      await expectActualZoom(browser, factor);
      await expectInsideViewport(page, {
        selector: ".usa-tooltip__trigger",
        count: shipped[variant].length,
      });
      await expectEachTooltipFits(page, variant);
      await page.keyboard.press("Escape");
      await expectShown(page, [], "after Escape on the last trigger");
      await expectZoomUnchanged(browser, factor);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await browser.close();
    }
  }
}

describe("default variant", () => {
  test("[TT-Z01] Tooltips fit beside their triggers from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[TT-Z02] Tooltips fit beside their triggers at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("utility variant", () => {
  test("[TT-Z01] Tooltips fit beside their triggers at 200% zoom", async () => {
    await expectUsableAtEachZoom("utility", [2]);
  });

  test("[TT-Z02] Tooltips fit beside their triggers at 400% zoom", async () => {
    await expectUsableAtEachZoom("utility", [4]);
  });
});

describe("test pattern", () => {
  test("[TT-Z01] Tooltips fit beside their triggers at 200% zoom", async () => {
    await expectUsableAtEachZoom("test", [2]);
  });

  test("[TT-Z02] Tooltips fit beside their triggers at 400% zoom", async () => {
    await expectUsableAtEachZoom("test", [4]);
  });
});

describe("non-button test pattern", () => {
  test("[TT-Z01] Tooltips fit beside their triggers at 200% zoom", async () => {
    await expectUsableAtEachZoom("non-button", [2]);
  });

  test("[TT-Z02] Tooltips fit beside their triggers at 400% zoom", async () => {
    await expectUsableAtEachZoom("non-button", [4]);
  });
});
