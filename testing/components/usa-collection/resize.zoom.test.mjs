import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectCollectionFits,
  lengthenTitles,
} from "#components/usa-collection/fit.mjs";
import { walkLinks } from "#components/usa-collection/collection.mjs";
import {
  expectActualZoom,
  openZoomedCollection,
} from "#components/usa-collection/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the collection, then Tab through
 * its title links.
 * Expected: at each factor every title, text part and picture fits
 * unclipped without horizontal scrolling, and Tab reaches every title link
 * in order with the collection still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  for (const factor of factors) {
    const zoomed = await openZoomedCollection(server.url, { variant, factor });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectCollectionFits(zoomed.page, variant);
      await walkLinks(zoomed.page, variant);
      await expectCollectionFits(zoomed.page, variant);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[CL-Z01] Titles and item text fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[CL-Z02] Long titles wrap and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4], lengthenTitles);
  });
});

describe("fancy-date variant", () => {
  test("[CL-Z01] Titles and calendar dates fit and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("fancy-date", [2]);
  });

  test("[CL-Z02] Titles and calendar dates fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("fancy-date", [4]);
  });
});

describe("media variant", () => {
  test("[CL-Z01] Titles, item text and pictures fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("media", resizeFactors);
  });

  test("[CL-Z02] Long titles wrap beside their pictures and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("media", [4], lengthenTitles);
  });
});

describe("only-headers variant", () => {
  test("[CL-Z01] Titles and sources fit and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("only-headers", [2]);
  });

  test("[CL-Z02] Titles and sources fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("only-headers", [4]);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: keep the long titles on one line at 400% zoom.
   * Expected: the check rejects title text outside the viewport.
   */
  test("[CL-Z02] A title that cannot wrap at 400% zoom fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("default", [4], async (page) => {
        await lengthenTitles(page);
        await page.addStyleTag({
          content:
            ".usa-collection__heading a { white-space: nowrap !important; }",
        });
      }),
    ).rejects.toThrow("outside the viewport");
  });

  /**
   * Scenario: fix each description at 24px, less than one line, with hidden
   * overflow, then zoom to 200%.
   * Expected: the check rejects text the descriptions clip.
   */
  test("[CL-Z01] A description of fixed height fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("default", [2], async (page) => {
        await page.addStyleTag({
          content:
            ".usa-collection__description { height: 24px !important; overflow: hidden !important; }",
        });
      }),
    ).rejects.toThrow("Text is clipped by P");
  });
});
