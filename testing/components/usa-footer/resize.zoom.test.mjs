import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-footer/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectFooterFits,
  expectMobileBigFooterFits,
  textBlockCounts,
} from "#components/usa-footer/fit.mjs";
import {
  closeSections,
  expectSectionsMatchWidth,
  mobileBreakpoint,
  walkFooter,
} from "#components/usa-footer/footer.mjs";
import {
  expectActualZoom,
  openZoomedFooter,
} from "#components/usa-footer/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the footer, opening each big footer
 * section where the zoomed width shows section buttons, then Tab through it.
 * Expected: at each factor every shown text block fits unclipped without
 * horizontal scrolling, and Tab reaches every control in order, opening each
 * section with Enter, with the footer still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  for (const factor of factors) {
    const zoomed = await openZoomedFooter(server.url, { variant, factor });
    try {
      const { width } = await expectActualZoom(zoomed, factor);
      const { page } = zoomed;
      await expectSectionsMatchWidth(page);
      await prepare(page);
      const collapsed = variant === "big" && width < mobileBreakpoint;
      if (collapsed) {
        await expectMobileBigFooterFits(page);
        await closeSections(page);
      } else await expectFooterFits(page, textBlockCounts[variant]);
      await walkFooter(page, variant, undefined, { collapsed });
      if (!collapsed) await expectFooterFits(page, textBlockCounts[variant]);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[FT-Z01] Footer content fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[FT-Z02] Footer content fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("big variant", () => {
  test("[FT-Z01] Footer content fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("big", resizeFactors);
  });

  test("[FT-Z02] Sections open, content fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("big", [4]);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: keep the big footer's secondary links on one line at 400%
   * zoom.
   * Expected: the check rejects link text outside the viewport.
   */
  test(
    "[FT-Z02] A secondary link that cannot wrap at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom("big", [4], (page) =>
          page.addStyleTag({
            content:
              ".usa-footer__secondary-link a { white-space: nowrap !important; }",
          }),
        ),
      ).rejects.toThrow("Text must stay inside the viewport");
    },
  );
});

describe("slim variant", () => {
  test("[FT-Z01] Footer content fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("slim", resizeFactors);
  });

  test("[FT-Z02] Footer content fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("slim", [4]);
  });
});
