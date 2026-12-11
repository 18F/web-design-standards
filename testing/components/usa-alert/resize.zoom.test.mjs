import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-alert/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { alerts, walkLinks } from "#components/usa-alert/alerts.mjs";
import {
  expectAlertTextFits,
  expectListLevelsIndented,
  lengthenText,
} from "#components/usa-alert/fit.mjs";
import {
  expectActualZoom,
  openZoomedAlert,
} from "#components/usa-alert/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: open the variant at each browser zoom factor in `factors`, with
 * `prepare` run on the page first; check the alert, then Tab through its
 * links.
 * Expected: at each factor the alert's text fits unclipped, clear of the
 * icon and without horizontal scrolling, nested list levels stay indented,
 * and Tab reaches every link in order with the text still fitting.
 */
async function expectUsableAtEachZoom(
  variant,
  factors,
  prepare = async () => {},
) {
  for (const factor of factors) {
    const zoomed = await openZoomedAlert(server.url, { variant, factor });
    try {
      await expectActualZoom(zoomed, factor);
      await prepare(zoomed.page);
      await expectAlertTextFits(zoomed.page, variant);
      if (alerts[variant].list)
        await expectListLevelsIndented(zoomed.page, `at ${factor * 100}%`);
      await walkLinks(zoomed.page, variant);
      await expectAlertTextFits(zoomed.page, variant);
    } finally {
      await zoomed.close();
    }
  }
}

describe("default variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4], lengthenText);
  });
});

describe("emergency variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("emergency", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("emergency", [4], lengthenText);
  });
});

describe("error variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("error", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("error", [4], lengthenText);
  });

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: lengthen the error alert's text and keep it on one line at
   * 200% zoom.
   * Expected: the check rejects text outside the viewport.
   */
  test(
    "[AL-Z01] Text that cannot wrap at 200% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom("error", [2], async (page) => {
          await lengthenText(page);
          await page.addStyleTag({
            content: ".usa-alert__text { white-space: nowrap !important; }",
          });
        }),
      ).rejects.toThrow("outside the viewport");
    },
  );

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: keep the long text of the error alert on one line at 400%
   * zoom.
   * Expected: the check rejects text outside the viewport.
   */
  test(
    "[AL-Z02] Text that cannot wrap at 400% zoom fails the zoom check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectUsableAtEachZoom("error", [4], async (page) => {
          await lengthenText(page);
          await page.addStyleTag({
            content: ".usa-alert__text { white-space: nowrap !important; }",
          });
        }),
      ).rejects.toThrow("outside the viewport");
    },
  );
});

describe("info variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("info", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("info", [4], lengthenText);
  });
});

describe("no-header variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("no-header", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("no-header", [4], lengthenText);
  });
});

describe("no-icon variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("no-icon", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("no-icon", [4], lengthenText);
  });
});

describe("slim variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("slim", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("slim", [4], lengthenText);
  });
});

describe("success variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("success", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("success", [4], lengthenText);
  });
});

describe("warning variant", () => {
  test("[AL-Z01] Text fits and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("warning", resizeFactors);
  });

  test("[AL-Z02] Long text wraps and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("warning", [4], lengthenText);
  });
});

describe("test variant", () => {
  test("[AL-Z01] Text fits, list levels stay indented and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("test", resizeFactors);
  });

  test("[AL-Z02] Long text wraps, list levels stay indented and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("test", [4], lengthenText);
  });
});
