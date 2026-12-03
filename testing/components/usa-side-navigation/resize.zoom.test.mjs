import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectLevelsIndented,
  expectLinksFit,
  lengthenLinks,
} from "#components/usa-side-navigation/fit.mjs";
import {
  layouts,
  walkLinks,
} from "#components/usa-side-navigation/sidenav.mjs";
import {
  expectActualZoom,
  openZoomedSideNavigation,
} from "#components/usa-side-navigation/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the links, then Tab through them.
 * Expected: at each factor every link fits unclipped without horizontal
 * scrolling, deeper levels stay indented, and Tab reaches every link in
 * order with the links still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  const count = layouts[variant].length;
  for (const factor of factors) {
    const zoomed = await openZoomedSideNavigation(server.url, {
      variant,
      factor,
    });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectLinksFit(zoomed.page, count);
      await expectLevelsIndented(zoomed.page, variant, `at ${factor * 100}%`);
      await walkLinks(zoomed.page, variant);
      await expectLinksFit(zoomed.page, count);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[SN-Z01] Links fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[SN-Z02] Links fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("two-levels variant", () => {
  test("[SN-Z01] Links fit, levels stay indented and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("two-levels", [2]);
  });

  test("[SN-Z02] Links fit, levels stay indented and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("two-levels", [4]);
  });
});

describe("three-levels variant", () => {
  test("[SN-Z01] Links fit, levels stay indented and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("three-levels", resizeFactors);
  });

  test("[SN-Z02] Long labels wrap, levels stay indented and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("three-levels", [4], lengthenLinks);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: keep the long grandchild labels on one line at 400% zoom.
   * Expected: the check rejects link text outside the viewport.
   */
  test(
    "[SN-Z02] A link that cannot wrap at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom("three-levels", [4], async (page) => {
          await lengthenLinks(page);
          await page.addStyleTag({
            content:
              ".usa-sidenav__sublist .usa-sidenav__sublist a { white-space: nowrap !important; }",
          });
        }),
      ).rejects.toThrow("outside the viewport");
    },
  );
});
