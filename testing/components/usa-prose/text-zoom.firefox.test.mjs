import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-prose/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import {
  expectProseFits,
  expectProseMarkersBesideItems,
} from "#components/usa-prose/fit.mjs";

/**
 * Firefox text-only zoom at 200%. `ui.textScaleFactor` is the
 * operating-system text scale and `browser.display.os-zoom-behavior: 2`
 * applies it as text zoom, the same mechanism as Firefox "Zoom text only":
 * font sizes double while the layout viewport and device pixel ratio stay the
 * same.
 */
const textZoom = {
  "ui.textScaleFactor": 200,
  "browser.display.os-zoom-behavior": 2,
};

/** Every element whose own text the example shows: 48 of them. */
const textElements =
  "#prose-example :is(h1, h2, h3, h4, h5, p, strong, li, caption, th, td)";
const textElementCount = 48;

const server = useFixtureServer(startFixtureServer);
let plain;
let zoomed;
beforeAll(async () => {
  plain = await firefox.launch();
  zoomed = await firefox.launch({ firefoxUserPrefs: textZoom });
});
afterAll(async () => {
  await plain?.close();
  await zoomed?.close();
});

/**
 * Opens the example in a fresh context of `browser`, with external requests
 * rejected, and closes the context after `run`.
 */
async function withProse(browser, run) {
  const context = await newIsolatedContext(browser, server.url);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await openFixturePage(page, server.url, { variant: "default" });
    return await run(page);
  } finally {
    await context.close();
  }
}

const textMetrics = (page) =>
  page.evaluate((selector) => {
    const size = (element) =>
      Number.parseFloat(getComputedStyle(element).fontSize);
    return {
      width: window.innerWidth,
      dpr: window.devicePixelRatio,
      root: size(document.documentElement),
      sizes: [...document.querySelectorAll(selector)].map(size),
    };
  }, textElements);

/**
 * Scenario: measure the font size of every text element unzoomed, then at
 * 200% text-only zoom.
 * Expected: every font size doubles while the viewport width and device pixel
 * ratio stay the same, so this is text zoom rather than browser zoom.
 */
async function expectDoubledText(page) {
  const baseline = await withProse(plain, textMetrics);
  const current = await textMetrics(page);
  expect(baseline.root, "Unzoomed root font size").toBe(16);
  expect(current.width, "Viewport width").toBe(baseline.width);
  expect(current.dpr, "Device pixel ratio").toBe(baseline.dpr);
  expect(current.sizes.length, "Text element count").toBe(textElementCount);
  expect(baseline.sizes.length, "Unzoomed text element count").toBe(
    textElementCount,
  );
  const ratios = current.sizes.map((size, index) =>
    Number((size / baseline.sizes[index]).toFixed(3)),
  );
  const problems = ratios
    .map((ratio, index) => ({ ratio, index }))
    .filter(({ ratio }) => ratio < 1.99 || ratio > 2.01)
    .map(
      ({ ratio, index }) =>
        `Text element ${index + 1} font size ratio is ${ratio}, not 2`,
    );
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

describe("default variant", () => {
  /**
   * Scenario: 200% text-only zoom at 1280px.
   * Expected: every heading, paragraph, list item, the caption and every table
   * cell stays painted, unclipped and clear of the others inside the viewport,
   * and every marker stays beside its item.
   */
  test("[PR-Z03] Every block and marker fits at 200% text-only zoom", async () => {
    await withProse(zoomed, async (page) => {
      await expectDoubledText(page);
      await expectProseFits(page);
      await expectProseMarkersBesideItems(page);
    });
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: at 200% text-only zoom, every paragraph is held to a 1.5em
   * height with hidden overflow.
   * Expected: the fit check rejects the paragraph text clipped by its box.
   */
  test(
    "[PR-Z03] A fixed-height paragraph at 200% text-only zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withProse(zoomed, async (page) => {
        await page.addStyleTag({
          content:
            ".usa-prose > p { height: 1.5em !important; overflow: hidden !important; }",
        });
        await expect(expectProseFits(page)).rejects.toThrow(
          /Text is clipped by P/,
        );
      });
    },
  );

  /**
   * Scenario: the plain, unzoomed browser.
   * Expected: the text zoom check rejects font sizes that did not double.
   */
  test(
    "[PR-Z03] Text at its unzoomed size fails the text zoom check",
    { tags: ["control"] },
    async () => {
      await withProse(plain, async (page) => {
        await expect(expectDoubledText(page)).rejects.toThrow(
          "font size ratio is 1, not 2",
        );
      });
    },
  );
});
