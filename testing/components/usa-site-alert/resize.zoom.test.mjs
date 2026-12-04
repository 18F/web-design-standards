import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectMessageFits,
  lengthenMessage,
} from "#components/usa-site-alert/fit.mjs";
import { walkLinks } from "#components/usa-site-alert/site-alert.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedSiteAlert,
} from "#components/usa-site-alert/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, each in
 * its own profile, with `prepare` run on the page first; check the message,
 * then Tab through the links. At 400% the viewport is 320px wide.
 * Expected: at each factor every block of the message fits unclipped without
 * horizontal scrolling and clear of the status icon, Tab reaches each link in
 * order, the zoom holds and the message still fits.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, async () => {
      const zoomed = await openZoomedSiteAlert(server.url, { variant, factor });
      try {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await prepare(zoomed.page);
        await expectMessageFits(zoomed.page, variant);
        await walkLinks(zoomed.page, variant);
        await expectZoomUnchanged(zoomed, factor);
        await expectMessageFits(zoomed.page, variant);
      } finally {
        await zoomed.close();
      }
    });
}

describe("default variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("info variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("info", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("info", [4]);
  });
});

describe("emergency variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency", [4]);
  });
});

describe("emergency-list variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency-list", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency-list", [4]);
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency-no-header", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency-no-header", [4]);
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency-no-icon", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency-no-icon", [4]);
  });
});

describe("emergency-slim variant", () => {
  test("[SA-Z01] The message fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency-slim", resizeFactors);
  });

  test("[SA-Z02] The message fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency-slim", [4]);
  });
});

/**
 * Negative controls break one fixture detail at browser zoom and prove the
 * zoom check rejects it.
 * Scenario: a story at browser zoom with one detail broken, as each control
 * describes.
 * Expected: the zoom check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide, and the lengthened list
   * items of the emergency list may not wrap.
   * Expected: the zoom check rejects the list item that ends outside the
   * viewport.
   */
  test("[SA-Z01] A message that cannot wrap at 200% zoom fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("emergency-list", [2], async (page) => {
        await lengthenMessage(page);
        await page.addStyleTag({
          content: ".usa-site-alert li { white-space: nowrap !important; }",
        });
      }),
    ).rejects.toThrow(/200%: .*li "The primary .* ends outside the viewport/);
  });

  /**
   * Scenario: at 400% zoom the slim emergency message starts at the left edge
   * of the alert body, under the status icon.
   * Expected: the zoom check rejects text that overlaps the status icon.
   */
  test("[SA-Z02] A message drawn under the icon at 400% zoom fails the zoom check", async () => {
    await expect(
      expectUsableAtEachZoom("emergency-slim", [4], async (page) => {
        await page.addStyleTag({
          content:
            ".usa-site-alert .usa-alert__body > * { margin-left: 0 !important; }",
        });
      }),
    ).rejects.toThrow('400%: Site alert 1 status icon overlaps "');
  });
});
