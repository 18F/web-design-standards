import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-typography/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectTextFits } from "#components/usa-typography/fit.mjs";

/**
 * Firefox text-only zoom: `ui.textScaleFactor` sets the operating-system text
 * scale and `browser.display.os-zoom-behavior: 2` applies it to content as
 * text zoom rather than full-page zoom. Text doubles while the CSS viewport
 * and device pixel ratio stay the same, unlike the Chromium tab zoom rows.
 */
const textZoomPrefs = {
  "ui.textScaleFactor": 200,
  "browser.display.os-zoom-behavior": 2,
};

const server = useFixtureServer(startFixtureServer);
let baseline;
let zoomed;
beforeAll(async () => {
  baseline = await firefox.launch();
  zoomed = await firefox.launch({ firefoxUserPrefs: textZoomPrefs });
});
afterAll(async () => {
  await Promise.all([baseline?.close(), zoomed?.close()]);
});

async function openTypography(browser, variant) {
  const context = await newIsolatedContext(browser, server.url);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await openFixturePage(page, server.url, { variant });
  return { page, close: () => context.close() };
}

/**
 * The viewport, the font size of every element that shows text, and the
 * maximum width of every element that limits its line length with a length
 * rather than a percentage.
 */
const measure = (page) =>
  page.evaluate(() => {
    const label = (element) =>
      `${element.tagName} "${element.textContent.replace(/\s+/g, " ").trim().slice(0, 30)}"`;
    const elements = [...document.querySelectorAll("#typography-example *")];
    return {
      width: window.innerWidth,
      dpr: window.devicePixelRatio,
      text: elements
        .filter((element) =>
          [...element.childNodes].some(
            (node) => node.nodeType === 3 && node.textContent.trim(),
          ),
        )
        .map((element) => ({
          label: label(element),
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
        })),
      measures: elements
        .filter((element) => getComputedStyle(element).maxWidth.endsWith("px"))
        .map((element) => ({
          label: label(element),
          maxWidth: Number.parseFloat(getComputedStyle(element).maxWidth),
        })),
    };
  });

/** `after` is twice `before`, to within 1%. `subject` names the size. */
function expectDoubled(after, before, subject) {
  const ratio = after / before;
  expect(ratio, `${subject} text zoom ratio`).toBeGreaterThanOrEqual(1.99);
  expect(ratio, `${subject} text zoom ratio`).toBeLessThanOrEqual(2.01);
}

/**
 * Every element's text and every line length limit measured with text zoom
 * is twice its size without it, while the viewport width and pixel ratio
 * stay the same.
 */
function expectSizesDoubled(before, after) {
  expect(after.width, "Viewport width").toBe(before.width);
  expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
  expect(before.text.length, "Elements with text").toBeGreaterThan(0);
  expect(after.text, "Zoomed elements with text").toHaveLength(
    before.text.length,
  );
  for (const [index, { label, fontSize }] of after.text.entries())
    expectDoubled(fontSize, before.text[index].fontSize, `${label} font size`);
  expect(after.measures, "Zoomed line length limits").toHaveLength(
    before.measures.length,
  );
  for (const [index, { label, maxWidth }] of after.measures.entries())
    expectDoubled(
      maxWidth,
      before.measures[index].maxWidth,
      `${label} max-width`,
    );
}

/**
 * Scenario: the same variant in default Firefox and in Firefox with 200%
 * text zoom, both 1280px wide.
 * Expected: every element's text and every line length limit is twice its
 * unzoomed size while the viewport width and pixel ratio stay unchanged,
 * and all text, the table included, is painted, unclipped, not overlapping
 * and inside the viewport.
 */
async function expectTextDoublesAndFits(variant, { table = false } = {}) {
  const unzoomed = await openTypography(baseline, variant);
  const enlarged = await openTypography(zoomed, variant);
  try {
    expectSizesDoubled(
      await measure(unzoomed.page),
      await measure(enlarged.page),
    );
    await expectTextFits(enlarged.page, variant, { table });
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[TY-Z03] Text and line lengths double and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("default", { table: true });
  });
});

describe("headings variant", () => {
  test("[TY-Z03] Text and line lengths double and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("headings", { table: true });
  });
});

describe("line-length variant", () => {
  test("[TY-Z03] Text and its 68ex line length double and the paragraph fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("line-length");
  });
});

describe("spacing variant", () => {
  test("[TY-Z03] Text and line lengths double and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("spacing");
  });
});

describe("fonts variant", () => {
  test("[TY-Z03] Text doubles and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("fonts");
  });
});

describe("consumer display example", () => {
  test("[TY-Z03] Text and line lengths double and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("display");
  });
});

describe("consumer dark background example", () => {
  test("[TY-Z03] Text doubles and all text fits at 200% text-only zoom", async () => {
    await expectTextDoublesAndFits("dark-background");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: one detail fixed in px, in default Firefox and with 200% text
 * zoom.
 * Expected: the text zoom check rejects the detail that does not grow with
 * the text.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the line length paragraph's maximum width is fixed at 500px.
   * Expected: the text zoom check rejects a line length limit that stays the
   * same while the text doubles.
   */
  test("[TY-Z03] A line length fixed in pixels fails the text zoom check", async () => {
    const unzoomed = await openTypography(baseline, "line-length");
    const enlarged = await openTypography(zoomed, "line-length");
    try {
      const fixed = ".usa-prose > p { max-width: 500px !important; }";
      await unzoomed.page.addStyleTag({ content: fixed });
      await enlarged.page.addStyleTag({ content: fixed });
      const before = await measure(unzoomed.page);
      const after = await measure(enlarged.page);
      expect(() => expectSizesDoubled(before, after)).toThrow(
        'P "75 characters (68ex) max-width" max-width text zoom ratio',
      );
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });

  /**
   * Scenario: the line length paragraph is held to the height of its
   * unzoomed text with hidden overflow.
   * Expected: the paragraph fits without text zoom, and the fit check
   * reports text clipped by the paragraph with it.
   */
  test("[TY-Z03] A paragraph clipped at its unzoomed height fails the text zoom check", async () => {
    const unzoomed = await openTypography(baseline, "line-length");
    const enlarged = await openTypography(zoomed, "line-length");
    try {
      const height = await unzoomed.page
        .locator(".usa-prose > p")
        .evaluate((paragraph) =>
          Math.ceil(paragraph.getBoundingClientRect().height),
        );
      const clip = `.usa-prose > p { height: ${height}px !important; overflow: hidden !important; }`;
      await unzoomed.page.addStyleTag({ content: clip });
      await enlarged.page.addStyleTag({ content: clip });
      await expectTextFits(unzoomed.page, "line-length");
      await expect(
        expectTextFits(enlarged.page, "line-length"),
      ).rejects.toThrow("Text is clipped by P");
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
