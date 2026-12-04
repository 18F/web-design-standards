import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { layouts, links } from "#components/usa-link/links.mjs";
import { expectLinksFit } from "#components/usa-link/assertions.mjs";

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

async function openLinks(browser, variant) {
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
      links: [...document.querySelectorAll(selector)].map((element) => ({
        name: element.textContent.trim(),
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      })),
    }),
    links,
  );

/**
 * Scenario: the same variant in default Firefox and in Firefox with 200%
 * text zoom.
 * Expected: every link's computed text is twice its unzoomed size while the
 * viewport width and pixel ratio stay unchanged, and every link wraps
 * unclipped inside the viewport with its icon beside its last word, without
 * horizontal scrolling.
 */
async function expectLinksFitAtDoubleTextSize(variant) {
  const unzoomed = await openLinks(baseline, variant);
  const enlarged = await openLinks(zoomed, variant);
  try {
    const before = await measure(unzoomed.page);
    const after = await measure(enlarged.page);
    expect(after.width, "Viewport width").toBe(before.width);
    expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
    expect(before.links, "Links").toHaveLength(layouts[variant].length);
    expect(after.links, "Zoomed links").toHaveLength(before.links.length);
    for (const [index, { name, fontSize }] of after.links.entries()) {
      expect(name, "Zoomed link name").toBe(before.links[index].name);
      const ratio = fontSize / before.links[index].fontSize;
      expect(ratio, `${name} text zoom ratio`).toBeGreaterThanOrEqual(1.99);
      expect(ratio, `${name} text zoom ratio`).toBeLessThanOrEqual(2.01);
    }
    await expectLinksFit(enlarged.page, variant);
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[LK-Z03] Links fit at 200% text-only zoom", async () => {
    await expectLinksFitAtDoubleTextSize("default");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-Z03] Links fit at 200% text-only zoom", async () => {
    await expectLinksFitAtDoubleTextSize("long-labels");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: links made inline blocks pinned, with their line height, to the
 * height of their unzoomed text, in default Firefox and with 200% text zoom.
 * Expected: they fit without text zoom, and the fit check reports text
 * clipped by the link with it.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[LK-Z03] A link clipped at its unzoomed text height fails the text zoom check", async () => {
    const unzoomed = await openLinks(baseline, "default");
    const enlarged = await openLinks(zoomed, "default");
    try {
      const height = await unzoomed.page
        .locator(links)
        .first()
        .evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element.firstChild);
          return Math.ceil(range.getBoundingClientRect().height) + 2;
        });
      const clip = `#link-example a { display: inline-block !important; height: ${height}px !important; line-height: ${height}px !important; overflow: hidden !important; }`;
      await unzoomed.page.addStyleTag({ content: clip });
      await enlarged.page.addStyleTag({ content: clip });
      await expectLinksFit(unzoomed.page, "default");
      await expect(expectLinksFit(enlarged.page, "default")).rejects.toThrow(
        /Text is clipped by A/,
      );
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
