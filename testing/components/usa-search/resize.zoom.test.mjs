import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectSubmissions,
  tabFromBefore,
  typeQuery,
} from "#components/usa-search/assertions.mjs";
import { expectSearchFits } from "#components/usa-search/fit.mjs";
import {
  expectActualZoom,
  openZoomedSearch,
} from "#components/usa-search/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Check the search fits, then Tab to the field, type a query and press
 * Enter, which submits it once.
 */
async function exerciseAtZoom(page) {
  await expectSearchFits(page);
  await tabFromBefore(page, 1);
  const entries = await typeQuery(page);
  await page.keyboard.press("Enter");
  await nextFrames(page);
  await expectSubmissions(page, [entries], "Submissions after Enter");
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtZoom(variant, factors) {
  for (const factor of factors) {
    const zoomed = await openZoomedSearch(server.url, { variant, factor });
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
   * Expected: the field and button fit without clipping or horizontal
   * scrolling, and a query typed into the field submits once on Enter.
   */
  test("[SR-Z01] The field and button fit and submit by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default", resizeFactors);
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: the field and button fit without clipping or horizontal
   * scrolling, and a query typed into the field submits once on Enter.
   */
  test("[SR-Z02] The field and button fit and submit by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("default", [4]);
  });
});

describe("big variant", () => {
  test("[SR-Z01] The field and button fit and submit by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("big", resizeFactors);
  });

  test("[SR-Z02] The field and button fit and submit by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("big", [4]);
  });
});

describe("small variant", () => {
  test("[SR-Z01] The field and button fit and submit by keyboard from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("small", resizeFactors);
  });

  test("[SR-Z02] The field and button fit and submit by keyboard at 400% zoom", async () => {
    await expectUsableAtZoom("small", [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 400% zoom, the default field keeps a minimum width of 400px.
   * Expected: the fit check rejects the button pushed past the 320px
   * viewport.
   */
  test(
    "[SR-Z02] A field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      const zoomed = await openZoomedSearch(server.url, {
        variant: "default",
        factor: 4,
      });
      try {
        await expectActualZoom(zoomed, 4);
        await zoomed.page.addStyleTag({
          content: ".usa-search input { min-width: 400px !important; }",
        });
        await expect(exerciseAtZoom(zoomed.page)).rejects.toThrow(
          /outside the viewport/,
        );
      } finally {
        await zoomed.close();
      }
    },
  );
});
