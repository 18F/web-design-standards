import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-breadcrumb/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectCollapsedTrailFits,
  expectFullTrailFits,
  wrappingTruncateCss,
} from "#components/usa-breadcrumb/fit.mjs";
import {
  tabThroughTrail,
  trails,
  walkLinks,
} from "#components/usa-breadcrumb/breadcrumb.mjs";
import {
  expectActualZoom,
  openZoomedBreadcrumb,
} from "#components/usa-breadcrumb/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the trail, then Tab through the
 * links. From 125% to 200% the 1280px window is at least 640px wide, so the
 * whole trail shows; at 400% it is 320px wide and only the parent link
 * shows.
 * Expected: at each factor the trail the width shows fits unclipped without
 * horizontal scrolling, before and after Tab. From 125% to 200% Tab reaches
 * every link in order; at 400% Tab reaches the parent link, each press
 * landing on a link later in document order than the one before.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  const parent = trails[variant].links.length - 1;
  for (const factor of factors) {
    const zoomed = await openZoomedBreadcrumb(server.url, { variant, factor });
    const collapsed = factor >= 4;
    const expectTrailFits = collapsed
      ? expectCollapsedTrailFits
      : expectFullTrailFits;
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectTrailFits(zoomed.page);
      if (collapsed)
        expect(
          await tabThroughTrail(zoomed.page, undefined, {
            unfocusedShots: false,
          }),
          `Links Tab reaches at ${factor * 100}% zoom`,
        ).toContain(parent);
      else await walkLinks(zoomed.page, variant);
      await expectTrailFits(zoomed.page);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[BC-Z01] Every crumb fits and Tab reaches every link from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[BC-Z02] The parent link fits and Tab reaches it at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: keep the whole trail on one line at 200% zoom.
   * Expected: the check rejects the current page, which ends outside the
   * viewport.
   */
  test(
    "[BC-Z01] A trail that cannot wrap at 200% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom("default", [2], (page) =>
          page.addStyleTag({
            content:
              ".usa-breadcrumb__list { white-space: nowrap !important; }",
          }),
        ),
      ).rejects.toThrow("outside the viewport");
    },
  );

  /**
   * Positive controls repair one layout detail the way USWDS could and prove
   * the check then accepts it.
   * Scenario: below 480px, take the hidden crumbs out of the Tab order, then
   * run the zoom check at 400%.
   * Expected: the check accepts the trail, where Tab reaches only the parent
   * link.
   */
  test(
    "[BC-Z02] A collapsed trail that leaves hidden crumbs out of the Tab order passes the zoom check",
    { tags: ["control"] },
    async () => {
      await expectUsableAtEachZoom("default", [4], (page) =>
        page.addStyleTag({
          content:
            "@media (max-width: 29.99em) { .usa-breadcrumb__list-item:not(:nth-last-child(2)):not(:last-child) { visibility: hidden !important; } }",
        }),
      );
    },
  );
});

describe("truncate variant", () => {
  /**
   * The truncate list keeps the trail on one line and hides what does not
   * fit, so it cuts off the current page name at every factor.
   * Scenario: open the truncate example at 125%, 150%, 175% and 200% browser
   * zoom, then check the whole trail and Tab through it.
   * Expected: every crumb fits unclipped without horizontal scrolling, and
   * Tab reaches every link in order.
   */
  test(
    "[BC-Z01] Every crumb fits and Tab reaches every link from 125% to 200% zoom",
    { tags: ["BC-TRUNCATE-CURRENT-PAGE-CUT"] },
    async () => {
      await expectUsableAtEachZoom("truncate", resizeFactors);
    },
  );

  test("[BC-Z02] The parent link fits and Tab reaches it at 400% zoom", async () => {
    await expectUsableAtEachZoom("truncate", [4]);
  });

  /**
   * Positive controls repair one layout detail the way USWDS could and prove
   * the check then accepts it, so a failing check measures the defect.
   * Scenario: let the truncate list wrap between crumbs, then run the zoom
   * check at 200%.
   * Expected: the check accepts the trail, whose whole current page name now
   * shows.
   */
  test(
    "[BC-Z01] A truncate list that wraps at 200% zoom passes the zoom check",
    { tags: ["control"] },
    async () => {
      await expectUsableAtEachZoom("truncate", [2], (page) =>
        page.addStyleTag({ content: wrappingTruncateCss }),
      );
    },
  );
});

describe("metadata integration", () => {
  test("[BC-Z01] Every crumb fits and Tab reaches every link from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("metadata", resizeFactors);
  });

  test("[BC-Z02] The parent link fits and Tab reaches it at 400% zoom", async () => {
    await expectUsableAtEachZoom("metadata", [4]);
  });
});
