import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-identifier/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectPartsFit,
  lengthenLinks,
} from "#components/usa-identifier/fit.mjs";
import { linksOf, walkLinks } from "#components/usa-identifier/identifier.mjs";
import {
  expectActualZoom,
  openZoomedIdentifier,
} from "#components/usa-identifier/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the identifier, then Tab through
 * its links.
 * Expected: at each factor the logos and every text block fit unclipped
 * without horizontal scrolling, and Tab reaches every link in order with
 * everything still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  const logos = linksOf(variant).filter(({ kind }) => kind === "logo").length;
  for (const factor of factors) {
    const zoomed = await openZoomedIdentifier(server.url, { variant, factor });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectPartsFit(zoomed.page, logos);
      await walkLinks(zoomed.page, variant);
      await expectPartsFit(zoomed.page, logos);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[ID-Z01] Every part fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[ID-Z02] Every part fits and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("default-spanish variant", () => {
  test("[ID-Z01] Every part fits and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("default-spanish", [2]);
  });
});

describe("multiple-logos variant", () => {
  test("[ID-Z01] Both logos and every part fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("multiple-logos", resizeFactors);
  });

  test("[ID-Z02] Long labels wrap beside both logos and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("multiple-logos", [4], lengthenLinks);
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-Z02] Long labels wrap and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("multiple-logos-spanish", [4], lengthenLinks);
  });
});

describe("no-logos variant", () => {
  test("[ID-Z01] Every part fits and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("no-logos", [2]);
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-Z01] Every part fits and keyboard use works at 200% zoom", async () => {
    await expectUsableAtEachZoom("taxpayer-disclaimer-spanish", [2]);
  });

  test("[ID-Z02] Long labels wrap and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom(
      "taxpayer-disclaimer-spanish",
      [4],
      lengthenLinks,
    );
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: keep the long USA.gov link on one line at 400% zoom.
   * Expected: the check rejects link text outside the viewport.
   */
  test(
    "[ID-Z02] A link that cannot wrap at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom(
          "taxpayer-disclaimer-spanish",
          [4],
          async (page) => {
            await lengthenLinks(page);
            await page.addStyleTag({
              content:
                ".usa-identifier__section--usagov a { white-space: nowrap !important; }",
            });
          },
        ),
      ).rejects.toThrow("outside the viewport");
    },
  );
});
