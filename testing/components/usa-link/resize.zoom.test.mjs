import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { walkLinks } from "#components/usa-link/links.mjs";
import { expectLinksFit } from "#components/usa-link/assertions.mjs";
import {
  expectActualZoom,
  openZoomedLink,
} from "#components/usa-link/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the links, then Tab through them.
 * Expected: at each factor every link wraps unclipped inside the viewport
 * with its icon beside its last word, nothing scrolls horizontally, and Tab
 * reaches every link in order with the links still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  for (const factor of factors) {
    const zoomed = await openZoomedLink(server.url, { variant, factor });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectLinksFit(zoomed.page, variant);
      await walkLinks(zoomed.page, variant);
      await expectLinksFit(zoomed.page, variant);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[LK-Z01] Links fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[LK-Z02] Links fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("consumer long-labels example", () => {
  test("[LK-Z01] Links fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("long-labels", resizeFactors);
  });

  test("[LK-Z02] Links fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("long-labels", [4]);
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
   * Scenario: keep each sentence with a long link on one line at 200% zoom.
   * Expected: the check rejects link text outside the viewport.
   */
  test("[LK-Z01] A sentence that cannot wrap at 200% zoom fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("long-labels", [2], (page) =>
        page.addStyleTag({
          content: "#link-example p { white-space: nowrap !important; }",
        }),
      ),
    ).rejects.toThrow("outside the viewport");
  });

  /**
   * Scenario: put each external icon on a line of its own at 400% zoom.
   * Expected: the check rejects the first external link, whose icon leaves
   * its last word.
   */
  test("[LK-Z02] An icon on a line of its own at 400% zoom fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("long-labels", [4], (page) =>
        page.addStyleTag({
          content: ".usa-link--external::after { display: block !important; }",
        }),
      ),
    ).rejects.toThrow(
      'The icon of link 2, "annual report on the accessibility of federal websites and digital services", must stay on the line of its last word',
    );
  });
});
