import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { expectButtonsFit } from "#components/usa-button-group/assertions.mjs";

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

/** Opens `variant` in its own isolated context of `browser`. */
async function openButtonGroup(browser, variant) {
  const context = await newIsolatedContext(browser, server.url);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await openFixturePage(page, server.url, { variant });
  return { page, close: () => context.close() };
}

const measure = (page) =>
  page.evaluate(() => ({
    width: window.innerWidth,
    dpr: window.devicePixelRatio,
    buttons: [...document.querySelectorAll(".usa-button")].map((element) => ({
      name: element.textContent.trim(),
      fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
    })),
  }));

/**
 * Scenario: the same variant in default Firefox and in Firefox with 200%
 * text zoom.
 * Expected: every button's computed text is twice its unzoomed size while
 * the viewport width and pixel ratio stay unchanged, and every label is
 * painted inside its button, unclipped, with no button overlapping another
 * beyond their shared stroke and no horizontal scrolling.
 */
async function expectLabelsFitAtDoubleTextSize(variant) {
  const unzoomed = await openButtonGroup(baseline, variant);
  const enlarged = await openButtonGroup(zoomed, variant);
  try {
    const before = await measure(unzoomed.page);
    const after = await measure(enlarged.page);
    expect(after.width, "Viewport width").toBe(before.width);
    expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
    expect(before.buttons.length, "Buttons").toBeGreaterThan(0);
    expect(after.buttons, "Zoomed buttons").toHaveLength(before.buttons.length);
    for (const [index, { name, fontSize }] of after.buttons.entries()) {
      expect(name, "Zoomed button name").toBe(before.buttons[index].name);
      const ratio = fontSize / before.buttons[index].fontSize;
      expect(ratio, `${name} text zoom ratio`).toBeGreaterThanOrEqual(1.99);
      expect(ratio, `${name} text zoom ratio`).toBeLessThanOrEqual(2.01);
    }
    await expectButtonsFit(enlarged.page);
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[BG-Z03] Labels fit at 200% text-only zoom", async () => {
    await expectLabelsFitAtDoubleTextSize("default");
  });
});

describe("segmented variant", () => {
  test("[BG-Z03] Labels fit at 200% text-only zoom", async () => {
    await expectLabelsFitAtDoubleTextSize("segmented");
  });
});

describe("text-wrapping variant", () => {
  test("[BG-Z03] Labels fit at 200% text-only zoom", async () => {
    await expectLabelsFitAtDoubleTextSize("text-wrapping");
  });
});

describe("nested variant", () => {
  test("[BG-Z03] Labels fit at 200% text-only zoom", async () => {
    await expectLabelsFitAtDoubleTextSize("nested");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: boxed buttons with no vertical padding, pinned to the height of
 * their unzoomed text, in default Firefox and with 200% text zoom.
 * Expected: they fit without text zoom, and with it the fit check rejects the
 * Back label for running outside its button.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[BG-Z03] A button clipped at its unzoomed text height fails the text zoom check", async () => {
    const unzoomed = await openButtonGroup(baseline, "default");
    const enlarged = await openButtonGroup(zoomed, "default");
    try {
      const height = await unzoomed.page
        .locator(".usa-button")
        .first()
        .evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element.firstChild);
          return Math.ceil(range.getBoundingClientRect().height) + 2;
        });
      const clip = `.usa-button { height: ${height}px !important; padding-block: 0 !important; overflow: hidden !important; }`;
      await unzoomed.page.addStyleTag({ content: clip });
      await enlarged.page.addStyleTag({ content: clip });
      await expectButtonsFit(unzoomed.page);
      await expect(expectButtonsFit(enlarged.page)).rejects.toThrow(
        /Text extends outside label 1: Back/,
      );
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
