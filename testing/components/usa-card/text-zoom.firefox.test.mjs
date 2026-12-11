import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-card/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectCardsFit, layouts } from "#components/usa-card/cards.mjs";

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

async function openCards(browser, variant) {
  const context = await newIsolatedContext(browser, server.url);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await openFixturePage(page, server.url, { variant });
  return { page, close: () => context.close() };
}

/** The viewport, and the computed font size of each card's text parts. */
const measure = (page) =>
  page.evaluate(() => ({
    width: window.innerWidth,
    dpr: window.devicePixelRatio,
    parts: [
      ...document.querySelectorAll(
        ".usa-card__heading, .usa-card__body, .usa-card__footer .usa-button",
      ),
    ].map((element, index) => ({
      name: `${element.className.split(" ")[0]} ${index + 1}`,
      fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
    })),
  }));

/**
 * Scenario: the same story in default Firefox and in Firefox with 200% text
 * zoom, at the 1280px window.
 * Expected: every card heading, body and link is computed at twice its
 * unzoomed text size while the viewport width and pixel ratio stay
 * unchanged, and every card still fits its heading, image, text and link.
 */
async function expectCardsFitAtDoubleTextSize(variant) {
  const unzoomed = await openCards(baseline, variant);
  const enlarged = await openCards(zoomed, variant);
  try {
    const before = await measure(unzoomed.page);
    const after = await measure(enlarged.page);
    expect(after.width, "Viewport width").toBe(before.width);
    expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
    expect(before.parts, "Card text parts").toHaveLength(
      layouts[variant].length * 3,
    );
    expect(after.parts, "Zoomed card text parts").toHaveLength(
      before.parts.length,
    );
    for (const [index, { name, fontSize }] of after.parts.entries()) {
      const ratio = fontSize / before.parts[index].fontSize;
      expect(ratio, `${name} text zoom ratio`).toBeGreaterThanOrEqual(1.99);
      expect(ratio, `${name} text zoom ratio`).toBeLessThanOrEqual(2.01);
    }
    await expectCardsFit(enlarged.page, variant);
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[CD-Z03] Cards fit at 200% text-only zoom", async () => {
    await expectCardsFitAtDoubleTextSize("default");
  });
});

describe("flag variant", () => {
  test("[CD-Z03] Cards fit at 200% text-only zoom", async () => {
    await expectCardsFitAtDoubleTextSize("flag");
  });
});

describe("media variant", () => {
  test("[CD-Z03] Cards fit at 200% text-only zoom", async () => {
    await expectCardsFitAtDoubleTextSize("media");
  });
});

describe("test variant", () => {
  test("[CD-Z03] Cards fit at 200% text-only zoom", async () => {
    await expectCardsFitAtDoubleTextSize("test");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the flag cards' bodies are pinned to the height of their
 * unzoomed text and hide overflow, in default Firefox and with 200% text
 * zoom.
 * Expected: they fit without text zoom, and the fit check reports text
 * clipped by the body with it.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[CD-Z03] A card body clipped at its unzoomed text height fails the text zoom check", async () => {
    const unzoomed = await openCards(baseline, "flag");
    const enlarged = await openCards(zoomed, "flag");
    try {
      const height = await unzoomed.page
        .locator(".usa-card__body")
        .first()
        .evaluate((element) =>
          Math.ceil(element.getBoundingClientRect().height),
        );
      const clip = `.usa-card__body { flex: none !important; height: ${height}px !important; overflow: hidden !important; }`;
      await unzoomed.page.addStyleTag({ content: clip });
      await enlarged.page.addStyleTag({ content: clip });
      await expectCardsFit(unzoomed.page, "flag");
      await expect(expectCardsFit(enlarged.page, "flag")).rejects.toThrow(
        /Text is clipped by DIV/,
      );
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
