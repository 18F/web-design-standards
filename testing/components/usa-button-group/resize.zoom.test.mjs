import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { trimmedText } from "#support/text.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import { clicks } from "#components/usa-button/activation.mjs";
import {
  expectButtonsFit,
  expectTabOrder,
  focusableSelector,
} from "#components/usa-button-group/assertions.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedButtonGroup,
} from "#components/usa-button-group/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom, runs
 * `run` and closes it, prefixing any failure with the zoom level.
 */
async function withZoomedButtonGroup(variant, factor, run) {
  const zoomed = await openZoomedButtonGroup(server.url, { variant, factor });
  try {
    await run(zoomed);
  } catch (error) {
    error.message = `${factor * 100}%: ${error.message}`;
    throw error;
  } finally {
    await zoomed.close();
  }
}

/**
 * Tab from the sentinel through every focusable control and back, then Tab
 * onto the first one and press Enter, which the page records as one click.
 */
async function expectKeyboardUseWorks(page) {
  const controls = page.locator(focusableSelector);
  await expectTabOrder(page, await controls.count());
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await clicks(page), "Clicks after Enter on the first control").toEqual(
    [await trimmedText(controls.first())],
  );
}

/**
 * Scenario: fresh-profile tab zoom at each factor in turn. At 400% the
 * viewport is 320px wide.
 * Expected: every control lies inside the viewport with its label painted
 * inside it, unclipped and not overlapping, Tab reaches every control with
 * the layout intact, and Enter activates.
 */
async function expectUsableAtEachZoom(variant, factors) {
  for (const factor of factors)
    await withZoomedButtonGroup(variant, factor, async (zoomed) => {
      const { page } = zoomed;
      const current = await expectActualZoom(zoomed, factor);
      if (factor === 4)
        expect(current.width, "Zoomed viewport width").toBe(320);
      await expectButtonsFit(page);
      await expectKeyboardUseWorks(page);
      await expectButtonsFit(page);
      await expectZoomUnchanged(zoomed, factor);
    });
}

/** Let segmented rows wrap, as default rows do below mobile-lg. */
const wrapSegmentedRows =
  ".usa-button-group--segmented { flex-wrap: wrap !important; }";

describe("default variant", () => {
  test("[BG-Z01] Controls fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("default", resizeFactors);
  });

  test("[BG-Z02] Controls fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("default", [4]);
  });
});

describe("segmented variant", () => {
  test("[BG-Z01] Controls fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("segmented", resizeFactors);
  });

  /**
   * Scenario: fresh-profile tab zoom at 400%, which leaves a 320px viewport
   * for the nine segmented rows.
   * Expected: every segment lies inside the viewport with its label painted
   * inside it, and keyboard use works.
   */
  test(
    "[BG-Z02] Controls fit and keyboard use works at 400% zoom",
    { tags: ["BG-SEGMENTED-ROW-CUT"] },
    async () => {
      await expectUsableAtEachZoom("segmented", [4]);
    },
  );
});

describe("text-wrapping variant", () => {
  test("[BG-Z01] Controls fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("text-wrapping", resizeFactors);
  });

  test("[BG-Z02] Controls fit and keyboard use works at 400% zoom", async () => {
    await expectUsableAtEachZoom("text-wrapping", [4]);
  });
});

describe("nested variant", () => {
  test("[BG-Z01] Controls fit and keyboard use works from 125% to 200% zoom", async () => {
    await expectUsableAtEachZoom("nested", resizeFactors);
  });

  /**
   * Scenario: fresh-profile tab zoom at 400%, which leaves a 320px viewport
   * for the segmented group and its nested segmented pair.
   * Expected: every control lies inside the viewport with its label painted
   * inside it, and keyboard use works.
   */
  test(
    "[BG-Z02] Controls fit and keyboard use works at 400% zoom",
    { tags: ["BG-SEGMENTED-ROW-CUT"] },
    async () => {
      await expectUsableAtEachZoom("nested", [4]);
    },
  );
});

/**
 * Negative controls break one fixture detail at browser zoom and prove the
 * fit check rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide, and the Continue
   * button is fixed at 700px, which forces horizontal scrolling.
   * Expected: the fit check rejects the button that ends outside the
   * viewport.
   */
  test("[BG-Z01] A button wider than the zoomed viewport fails the fit check", async () => {
    await withZoomedButtonGroup("default", 2, async ({ page }) => {
      await page.addStyleTag({
        content: "button.usa-button { width: 700px !important; }",
      });
      await expect(expectButtonsFit(page)).rejects.toThrow(
        /button "Continue" ends outside the viewport/,
      );
    });
  });

  /**
   * Scenario: at 400% zoom the text-wrapping story's labels get
   * `white-space: nowrap`, so the long labels run past the 320px viewport.
   * Expected: the fit check rejects a label that ends outside the viewport.
   */
  test("[BG-Z02] A label that cannot wrap at 400% zoom fails the fit check", async () => {
    await withZoomedButtonGroup("text-wrapping", 4, async ({ page }) => {
      await page.addStyleTag({
        content: ".usa-button { white-space: nowrap !important; }",
      });
      await expect(expectButtonsFit(page)).rejects.toThrow(
        /ends outside the viewport/,
      );
    });
  });
});

describe("positive controls", () => {
  /**
   * Scenario: at 400% zoom, let the segmented story's rows wrap, so a segment
   * that does not fit moves onto a line of its own.
   * Expected: the fit and keyboard checks accept it, so their rejection of
   * the shipped rows is not a measuring fault.
   */
  test(
    "[BG-Z02] A segmented row that wraps at 400% zoom passes the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedButtonGroup("segmented", 4, async ({ page }) => {
        await page.addStyleTag({ content: wrapSegmentedRows });
        await expectButtonsFit(page);
        await expectKeyboardUseWorks(page);
      });
    },
  );

  /**
   * Scenario: at 400% zoom, let the nested story's segmented rows wrap.
   * Expected: the fit and keyboard checks accept it, so their rejection of
   * the shipped nested pair is not a measuring fault.
   */
  test(
    "[BG-Z02] A nested segmented row that wraps at 400% zoom passes the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedButtonGroup("nested", 4, async ({ page }) => {
        await page.addStyleTag({ content: wrapSegmentedRows });
        await expectButtonsFit(page);
        await expectKeyboardUseWorks(page);
      });
    },
  );
});
