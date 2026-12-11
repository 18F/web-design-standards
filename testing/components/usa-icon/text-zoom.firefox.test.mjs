import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-icon/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectIconsFit } from "#components/usa-icon/fit.mjs";
import {
  expectIconsPainted,
  iconSelector,
} from "#components/usa-icon/paint.mjs";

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

async function openIcons(browser, variant) {
  const context = await newIsolatedContext(browser, server.url);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await openFixturePage(page, server.url, { variant });
  return { page, close: () => context.close() };
}

const measure = (page) =>
  page.evaluate(
    (selector) => ({
      width: window.innerWidth,
      dpr: window.devicePixelRatio,
      icons: [...document.querySelectorAll(selector)].map((element) => {
        const box = element.getBoundingClientRect();
        return { width: box.width, height: box.height };
      }),
    }),
    iconSelector,
  );

/**
 * Each icon's width and height at 200% text zoom is twice its unzoomed size,
 * while the viewport width and device pixel ratio stay unchanged.
 */
async function expectIconsDoubled(unzoomed, enlarged) {
  const before = await measure(unzoomed);
  const after = await measure(enlarged);
  expect(after.width, "Viewport width").toBe(before.width);
  expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
  expect(before.icons.length, "Icons").toBeGreaterThan(0);
  expect(after.icons, "Zoomed icons").toHaveLength(before.icons.length);
  for (const [index, size] of after.icons.entries())
    for (const side of ["width", "height"]) {
      const ratio = size[side] / before.icons[index][side];
      expect(ratio, `Icon ${index + 1} ${side} ratio`).toBeGreaterThanOrEqual(
        1.99,
      );
      expect(ratio, `Icon ${index + 1} ${side} ratio`).toBeLessThanOrEqual(
        2.01,
      );
    }
}

/**
 * Scenario: the same variant in default Firefox and in Firefox with 200%
 * text zoom.
 * Expected: every icon, `count` of them, is twice its unzoomed size while
 * the viewport width and pixel ratio stay unchanged, stays sized to its text
 * or its size class, lies unclipped inside the viewport and its containers
 * and paints its symbol with at least 3:1 contrast.
 */
async function expectIconsGrowWithText(variant, count) {
  const unzoomed = await openIcons(baseline, variant);
  const enlarged = await openIcons(zoomed, variant);
  try {
    await expectIconsDoubled(unzoomed.page, enlarged.page);
    await expectIconsFit(enlarged.page, count);
    await expectIconsPainted(enlarged.page, { count });
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[IC-Z03] Icons grow with their text and stay unclipped and painted at 200% text-only zoom", async () => {
    await expectIconsGrowWithText("default", 243);
  });
});

describe("sizes variant", () => {
  test("[IC-Z03] Icons grow with their text and stay unclipped and painted at 200% text-only zoom", async () => {
    await expectIconsGrowWithText("sizes", 9);
  });
});

describe("consumer standalone example", () => {
  test("[IC-Z03] Icons grow with their text and stay unclipped and painted at 200% text-only zoom", async () => {
    await expectIconsGrowWithText("standalone", 4);
  });
});

describe("consumer controls example", () => {
  test("[IC-Z03] Icons grow with their text and stay unclipped and painted at 200% text-only zoom", async () => {
    await expectIconsGrowWithText("controls", 2);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the standalone icons pinned to 16px square, in default Firefox
 * and with 200% text zoom.
 * Expected: the text zoom check reports the first icon the same size with
 * and without text zoom.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[IC-Z03] An icon fixed at 16px fails the text zoom check", async () => {
    const unzoomed = await openIcons(baseline, "standalone");
    const enlarged = await openIcons(zoomed, "standalone");
    try {
      const pin =
        "#icon-example .usa-icon { width: 16px !important; height: 16px !important; }";
      await unzoomed.page.addStyleTag({ content: pin });
      await enlarged.page.addStyleTag({ content: pin });
      await expect(
        expectIconsDoubled(unzoomed.page, enlarged.page),
      ).rejects.toThrow(/Icon 1 width ratio/);
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
