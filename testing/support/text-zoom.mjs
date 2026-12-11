import { afterAll, beforeAll } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "./isolation.mjs";

// Firefox text-only zoom at 200%, the same mechanism as Firefox "Zoom text
// only": `ui.textScaleFactor` sets the operating-system text scale and
// `browser.display.os-zoom-behavior: 2` applies it to content as text zoom
// rather than full-page zoom. Text doubles while the CSS viewport and device
// pixel ratio stay the same, unlike the Chromium tab zoom rows.
const textZoomPrefs = {
  "ui.textScaleFactor": 200,
  "browser.display.os-zoom-behavior": 2,
};

// One fixture server and two Firefox browsers per test file: one at the
// default text size and one with 200% text-only zoom. Returns `openUnzoomed`
// and `openZoomed`, which open `variant` in a fresh isolated context of their
// browser and resolve to `{ page, close }`, where `close` closes the context.
// Playwright actions wait at most 5 seconds, as in the browser projects.
export function useTextZoomBrowsers(startFixtureServer) {
  let server;
  let unzoomedBrowser;
  let zoomedBrowser;

  beforeAll(async () => {
    server = await startFixtureServer();
    [unzoomedBrowser, zoomedBrowser] = await Promise.all([
      firefox.launch(),
      firefox.launch({ firefoxUserPrefs: textZoomPrefs }),
    ]);
  });
  afterAll(async () => {
    try {
      await Promise.all([unzoomedBrowser?.close(), zoomedBrowser?.close()]);
    } finally {
      await server?.close();
    }
  });

  async function open(browser, variant) {
    const context = await newIsolatedContext(browser, server.url);
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      await openFixturePage(page, server.url, { variant });
      return { page, close: () => context.close() };
    } catch (error) {
      await context.close();
      throw error;
    }
  }

  return {
    openUnzoomed: (variant) => open(unzoomedBrowser, variant),
    openZoomed: (variant) => open(zoomedBrowser, variant),
  };
}
