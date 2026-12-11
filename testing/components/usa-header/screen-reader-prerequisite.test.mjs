import { describe } from "vitest";
import { createBrowserTest, expect } from "#support/browser.mjs";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import { menuButton, navPanel } from "#components/usa-header/header.mjs";
import {
  expectMobileNavClosed,
  openMobileNavWithKeyboard,
} from "#components/usa-header/assertions.mjs";

// The native reader windows: NVDA's Chromium viewport and VoiceOver's Safari
// window.
const nvdaViewport = { width: 1280, height: 800 };
const voiceOverViewport = { width: 1280, height: 900 };

// The suite's browser.mjs starts the stock server for every file that
// imports it. This file alone opens `breakpoint=wide` in a browser project, so it alone
// starts a server that compiles that build before any test runs.
const test = createBrowserTest({
  startFixtureServer: () => startFixtureServer({ wideBreakpoint: true }),
  readySelector: ".usa-header",
  openFixture: "openHeader",
  prerequisiteInputType: "search",
});

// Opens the stock and wide builds at `viewport` and opens the wide panel.
async function expectWideBuildShowsPanel(page, openHeader, viewport) {
  await page.setViewportSize(viewport);
  await openHeader("default");
  expect(await menuButton(page).isVisible()).toBe(false);
  expect(await navPanel(page).isVisible()).toBe(true);
  await openHeader("default", { breakpoint: "wide" });
  expect(await menuButton(page).isVisible()).toBe(true);
  await expectMobileNavClosed(page);
  await openMobileNavWithKeyboard(page);
}

/**
 * Scenario: at a native reader's window size, open the stock header, then
 * the same variant built with the header breakpoint raised to widescreen,
 * and open its panel with the keyboard.
 * Expected: the stock header is the desktop layout; the wide build shows the
 * menu button, keeps the navigation closed until activated, and opens the
 * panel on its close button. Otherwise the native panel checks would test
 * a layout no reader window shows.
 */
describe("native reader window sizes", { tags: ["prerequisite"] }, () => {
  test("[HD-N00] The wide build shows the menu button and panel in the NVDA viewport", async ({
    page,
    openHeader,
  }) => {
    await expectWideBuildShowsPanel(page, openHeader, nvdaViewport);
  });

  test("[HD-N00] The wide build shows the menu button and panel in the VoiceOver window", async ({
    page,
    openHeader,
  }) => {
    await expectWideBuildShowsPanel(page, openHeader, voiceOverViewport);
  });
});
