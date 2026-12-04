import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { expect } from "vitest";
import { isolate } from "../isolation.mjs";

const extensionPath = fileURLToPath(new URL("./extension", import.meta.url));

// The browser zoom levels a Z01 check covers, from 125% up to 200%.
export const resizeFactors = [1.25, 1.5, 1.75, 2];

// Runs `run` on a test-only page in a fresh Chromium browser, `viewport` sized
// when given. Test-only pages, never the product fixture, prove a zoom or fit
// check rejects the failure it exists to catch.
export async function withPage(viewport, run) {
  const browser = await chromium.launch({ channel: "chromium" });
  try {
    await run(await browser.newPage(viewport ? { viewport } : {}));
  } finally {
    await browser.close();
  }
}

// `name` labels errors and temporary profiles. `labelSelector` is the element
// whose computed font size shows that zoom reached the component; set
// `labelScales: false` when responsive breakpoints shrink that font size, so
// only device pixel ratio shows the text growth. Optional `contextOptions` and
// `preparePage` pin state such as time zone and clock.
export function createZoomDriver({
  name,
  labelSelector,
  labelScales = true,
  contextOptions = {},
  preparePage = async () => {},
}) {
  const dimensions = (page) =>
    page.evaluate(
      (selector) => ({
        width: window.innerWidth,
        dpr: window.devicePixelRatio,
        pinchScale: window.visualViewport.scale,
        htmlZoom: getComputedStyle(document.documentElement).zoom,
        bodyZoom: getComputedStyle(document.body).zoom,
        fontSize: Number.parseFloat(
          getComputedStyle(document.querySelector(selector)).fontSize,
        ),
      }),
      labelSelector,
    );

  // Real per-tab browser zoom, not CSS zoom or pinch: the layout viewport
  // shrinks, device pixel ratio and rendered text grow by `factor`. Returns
  // the zoomed dimensions.
  async function expectActualZoom({ page, baseline, zoom }, factor) {
    const current = await dimensions(page);
    expect(zoom.factor).toBeCloseTo(factor, 5);
    expect(zoom.settings).toMatchObject({
      mode: "automatic",
      scope: "per-tab",
    });
    expect(baseline.width).toBe(1280);
    expect(
      Math.abs(current.width - baseline.width / factor),
    ).toBeLessThanOrEqual(1);
    expect(current.dpr / baseline.dpr).toBeCloseTo(factor, 5);
    expect(current.pinchScale).toBe(1);
    expect([
      current.htmlZoom,
      current.bodyZoom,
      baseline.htmlZoom,
      baseline.bodyZoom,
    ]).toEqual(["1", "1", "1", "1"]);
    if (labelScales)
      expect(
        (current.fontSize * current.dpr) / baseline.dpr,
      ).toBeGreaterThanOrEqual(baseline.fontSize * factor);
    else expect(current.fontSize).toBeGreaterThan(0);
    return current;
  }

  // The tab is still zoomed by `factor`, for example after keyboard use.
  async function expectZoomUnchanged({ page, baseline }, factor) {
    expect((await dimensions(page)).dpr / baseline.dpr).toBeCloseTo(factor, 5);
  }

  return {
    dimensions,
    expectActualZoom,
    expectZoomUnchanged,
    openZoomed: (baseURL, options) =>
      openZoomed(baseURL, {
        ...options,
        name,
        dimensions,
        contextOptions,
        preparePage,
      }),
  };
}

// A unique profile per test prevents per-origin zoom and cookies leaking between
// cases. This uses Chromium's actual tab zoom API, not CSS or device emulation.
async function openZoomed(
  baseURL,
  { variant, factor, name, dimensions, contextOptions, preparePage },
) {
  const url = new URL(baseURL);
  if (
    url.protocol !== "http:" ||
    !["127.0.0.1", "localhost"].includes(url.hostname)
  ) {
    throw new Error("The zoom fixture must run on the local test server");
  }
  const profile = await mkdtemp(
    path.join(os.tmpdir(), `accessibility-${name}-zoom-`),
  );
  let context;
  const close = async () => {
    try {
      await context?.close();
    } finally {
      await rm(profile, { recursive: true, force: true });
    }
  };
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: "chromium",
      headless: true,
      viewport: null,
      locale: "en-US",
      reducedMotion: "reduce",
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        "--window-size=1280,960",
      ],
      ...contextOptions,
    });
    const worker =
      context.serviceWorkers()[0] ||
      (await context.waitForEvent("serviceworker", { timeout: 15000 }));
    if (!worker.url().startsWith("chrome-extension://"))
      throw new Error("Zoom extension did not start");
    await isolate(context, url.origin);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(15000);
    await preparePage(page);
    url.searchParams.set("variant", variant);
    const response = await page.goto(url.href);
    if (response.status() !== 200)
      throw new Error(`${name} zoom fixture did not load`);
    await page.evaluate(() => document.fonts.ready);
    const baseline = await dimensions(page);
    const result = await worker.evaluate(
      async ({ targetURL, zoom, component }) => {
        const matches = (await globalThis.chrome.tabs.query({})).filter(
          (tab) => tab.url === targetURL,
        );
        if (matches.length !== 1)
          throw new Error(
            `Expected one ${component} tab, received ${matches.length}`,
          );
        const tabId = matches[0].id;
        await globalThis.chrome.tabs.setZoomSettings(tabId, {
          mode: "automatic",
          scope: "per-tab",
        });
        await globalThis.chrome.tabs.setZoom(tabId, zoom);
        return {
          factor: await globalThis.chrome.tabs.getZoom(tabId),
          settings: await globalThis.chrome.tabs.getZoomSettings(tabId),
        };
      },
      { targetURL: url.href, zoom: factor, component: name },
    );
    await page.waitForFunction(
      ({ width, zoom }) => Math.abs(window.innerWidth - width / zoom) <= 1,
      { width: baseline.width, zoom: factor },
    );
    return { page, close, baseline, zoom: result };
  } catch (error) {
    await close();
    throw error;
  }
}
