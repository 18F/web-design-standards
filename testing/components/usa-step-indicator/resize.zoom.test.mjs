import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-step-indicator/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { expectIndicatorFits } from "#components/usa-step-indicator/fit.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedStepIndicator,
} from "#components/usa-step-indicator/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom and closes
 * it after `run`.
 */
async function withZoomedStepIndicator(variant, factor, run) {
  const zoomed = await openZoomedStepIndicator(server.url, {
    variant,
    factor,
  });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/**
 * At each browser zoom factor, in its own profile, the segments and the
 * heading's parts fit inside the viewport, painted, unclipped and clear of
 * each other. Where the step labels show (a viewport of 640px and up, which
 * every factor to 200% keeps), each label stays inside its segment, and
 * where counters show, each counter's circle stays within its segment's
 * sides, clear of the next counter and its label, and holds its number's
 * line. At 400% the viewport is 320px wide and the labels and counters are
 * hidden.
 */
async function expectFitsAtZoom(variant, factors) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedStepIndicator(variant, factor, async (zoomed) => {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await expectIndicatorFits(zoomed.page, variant);
        await expectZoomUnchanged(zoomed, factor);
      }),
    );
}

describe("default variant", () => {
  test("[SI-Z01] The segments, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("default", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("default", [4]);
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-Z01] The segments, counters, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("center-counters-sm", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("center-counters-sm", [4]);
  });
});

describe("center-counters variant", () => {
  test("[SI-Z01] The segments, counters, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("center-counters", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("center-counters", [4]);
  });
});

describe("center-no-labels variant", () => {
  test("[SI-Z01] The segments and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("center-no-labels", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("center-no-labels", [4]);
  });
});

describe("center variant", () => {
  test("[SI-Z01] The segments, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("center", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("center", [4]);
  });
});

describe("counters-sm variant", () => {
  test("[SI-Z01] The segments, counters, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("counters-sm", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("counters-sm", [4]);
  });
});

describe("counters variant", () => {
  test("[SI-Z01] The segments, counters, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("counters", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("counters", [4]);
  });
});

describe("no-labels variant", () => {
  test("[SI-Z01] The segments and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("no-labels", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("no-labels", [4]);
  });
});

describe("short variant", () => {
  test("[SI-Z01] The segments, labels and heading fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("short", resizeFactors);
  });

  test("[SI-Z02] The segments and heading fit at 400% zoom", async () => {
    await expectFitsAtZoom("short", [4]);
  });
});

/**
 * Negative controls break one layout detail at browser zoom and prove the
 * fit check rejects it.
 * Scenario: a step indicator example at browser zoom with one layout detail
 * broken, as each control describes.
 * Expected: the fit check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide and the step labels
   * show, and each label is held to one line's height with hidden overflow,
   * so the wrapped labels lose their second line.
   * Expected: the fit check reports the clipped label text.
   */
  test("[SI-Z01] A step label held to one line at 200% zoom fails the fit check", async () => {
    await withZoomedStepIndicator("default", 2, async ({ page }) => {
      await page.addStyleTag({
        content:
          ".usa-step-indicator__segment-label { height: 1em; overflow: hidden; }",
      });
      await expect(expectIndicatorFits(page, "default")).rejects.toThrow(
        /Text is clipped by SPAN/,
      );
    });
  });

  /**
   * Scenario: at 200% zoom the viewport is 640px wide and the counters show,
   * and the first counter's circle is widened to 200px, wider than its
   * segment.
   * Expected: the fit check reports the first counter extending past its
   * segment.
   */
  test("[SI-Z01] A counter wider than its segment at 200% zoom fails the fit check", async () => {
    await withZoomedStepIndicator("counters", 2, async ({ page }) => {
      await page.addStyleTag({
        content:
          ".usa-step-indicator__segment:first-child::before { width: 200px !important; }",
      });
      await expect(expectIndicatorFits(page, "counters")).rejects.toThrow(
        /Counter 1 extends past its segment/,
      );
    });
  });

  /**
   * Scenario: at 200% zoom the counters show, and each counter's number is
   * given a line three times its font size, taller than its circle.
   * Expected: the fit check reports the first counter's number line taller
   * than its circle.
   */
  test("[SI-Z01] A counter number taller than its circle at 200% zoom fails the fit check", async () => {
    await withZoomedStepIndicator("counters", 2, async ({ page }) => {
      await page.addStyleTag({
        content:
          ".usa-step-indicator__segment::before { line-height: 3 !important; }",
      });
      await expect(expectIndicatorFits(page, "counters")).rejects.toThrow(
        /Counter 1 number line [\d.]+px is taller than its [\d.]+px circle/,
      );
    });
  });

  /**
   * Scenario: at 400% zoom the viewport is 320px wide, and each segment
   * keeps a 100px minimum width, so the five segments need 500px and the
   * last ones run past the right edge.
   * Expected: the fit check reports the segments outside the viewport.
   */
  test("[SI-Z02] A segment list too wide for the 400% zoom viewport fails the fit check", async () => {
    await withZoomedStepIndicator("default", 4, async ({ page }) => {
      await page.addStyleTag({
        content: ".usa-step-indicator__segment { min-width: 100px; }",
      });
      await expect(expectIndicatorFits(page, "default")).rejects.toThrow(
        /Segment 4 spans/,
      );
    });
  });
});
