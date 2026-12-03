import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, expect } from "vitest";
import { chromium } from "playwright";
import { isTrustedRepository } from "./harness-config.mjs";
import { contrast, luminance, rgb, textContrastMinimum } from "./color.mjs";
import {
  desktopContext,
  newIsolatedContext,
  openFixturePage,
} from "./isolation.mjs";

const run = promisify(execFile);
const helper = fileURLToPath(
  new URL("./windows-contrast.ps1", import.meta.url),
);
// The OS and browser broadcast a palette change separately. Both are read
// every half second until they have converged, for up to 15 seconds.
const paletteFollowTimeout = 15000;
const paletteFollowInterval = 500;
// The test timeout for withInstalledPalette tests: each applies, checks and
// restores its installed palette.
export const installedPaletteTimeout = 180000;
// Headed Chromium reads the real Windows theme. Playwright otherwise defaults
// to forcedColors:"none" and colorScheme:"light". Explicit null removes those
// overrides so these assertions inspect the OS settings.
const followingContext = {
  viewport: desktopContext.viewport,
  locale: desktopContext.locale,
  forcedColors: null,
  colorScheme: null,
  contrast: null,
};

const colorRef = (value) => [
  value & 255,
  (value >>> 8) & 255,
  (value >>> 16) & 255,
];

// The repository must be one the harness configuration trusts; an empty list
// trusts none. windows-contrast.ps1 repeats this check for direct runs. Unit
// tests pass `env` and `platform` in place of the process's.
export function requireDisposableWindows(
  component,
  { env = process.env, platform = process.platform } = {},
) {
  if (
    platform !== "win32" ||
    env.GITHUB_ACTIONS !== "true" ||
    !isTrustedRepository(env.GITHUB_REPOSITORY) ||
    env.RUNNER_ENVIRONMENT !== "github-hosted" ||
    env.RUNNER_OS !== "Windows" ||
    env.ACCESSIBILITY_WINDOWS_CONTRAST !== "1" ||
    env.NATIVE_DESKTOP_ALLOWED !== "1"
  ) {
    throw new Error(
      `Actual Windows contrast tests for the ${component} require ACCESSIBILITY_WINDOWS_CONTRAST=1 on a disposable GitHub-hosted Windows runner`,
    );
  }
}

function throwFailures(errors, heading) {
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) {
    throw new AggregateError(
      errors,
      `${heading}:\n${errors.map((error, index) => `${index + 1}. ${error.message}`).join("\n")}`,
      { cause: errors[0] },
    );
  }
}

// The state readPaletteState returns once the OS still has the applied
// palette and the browser has followed it.
const followedPaletteState = (windows) => ({
  osActive: true,
  osBackground: colorRef(windows.window),
  osText: colorRef(windows.windowText),
  browserActive: true,
  browserBackground: colorRef(windows.window),
  browserText: colorRef(windows.windowText),
});

// Installed theme palettes can use cream or gray instead of pure white/black.
// Verify their polarity and contrast.
function expectPaletteContrast(windows, palette) {
  const background = colorRef(windows.window);
  const text = colorRef(windows.windowText);
  expect(
    luminance(background) > luminance(text),
    `The installed ${palette} palette must have the expected text/background polarity`,
  ).toBe(palette === "light");
  expect(
    contrast(background, text),
    "Native Canvas and CanvasText contrast",
  ).toBeGreaterThanOrEqual(textContrastMinimum);
}

// The saved-settings file for one component's palette changes. The
// workflow's cleanup step restores the same file after the tests.
export const contrastStateFile = (
  component,
  directory = process.env.RUNNER_TEMP || ".",
) => path.join(directory, `accessibility-${component}-contrast-state.json`);

// Installs real Windows contrast palettes for one component's
// high-contrast.windows tests. Call once at the top of the test file: it
// registers the hooks that refuse to run outside a disposable Windows runner
// and start the fixture server. `component` names the saved-settings file the
// workflow's cleanup step restores.
export function createWindowsContrast({ component, startFixtureServer }) {
  const stateFile = contrastStateFile(component);
  let server;
  // Applying and restoring a palette is slow, so a suite may apply its palette
  // once per describe and share one headed page between its tests.
  const session = {
    browser: null,
    page: null,
    palette: null,
    windows: null,
  };

  beforeAll(async () => {
    requireDisposableWindows(component);
    server = await startFixtureServer();
  });
  afterAll(async () => {
    await server?.close();
  });

  async function changeContrast(action, palette) {
    requireDisposableWindows(component);
    let stdout;
    try {
      const result = await run(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          helper,
          "-Action",
          action,
          "-StateFile",
          stateFile,
          ...(palette ? ["-Palette", palette] : []),
        ],
        // A cold theme transition may outlast the 30-second process deadline.
        // The PowerShell script still fails its own unstable 8-second readbacks.
        {
          timeout: action === "Apply" ? 60000 : 30000,
          windowsHide: true,
        },
      );
      stdout = result.stdout;
      if (result.stderr.trim()) process.stderr.write(result.stderr);
    } catch (error) {
      const phases = error.stderr?.trim().slice(-4000);
      if (phases) error.message += `\nWindows contrast phases:\n${phases}`;
      throw error;
    }
    return stdout.trim()
      ? JSON.parse(stdout.trim().replace(/^\uFEFF/, ""))
      : null;
  }

  // A page of `browser` that follows the installed theme and reaches only the
  // fixture server.
  async function openFollowingPage(browser, contextOptions) {
    const context = await newIsolatedContext(browser, server.url, {
      ...followingContext,
      ...contextOptions,
    });
    return context.newPage();
  }

  // Closes `browser` and restores the saved desktop settings, collecting each
  // failure in `errors` so one cannot skip the other.
  async function closeAndRestore(browser, errors) {
    try {
      await browser?.close();
    } catch (error) {
      errors.push(error);
    }
    try {
      if (existsSync(stateFile)) await changeContrast("Restore");
    } catch (error) {
      errors.push(error);
    }
  }

  // The installed Windows window/windowText colors and the browser's forced
  // colors state and Canvas/CanvasText, observed from the real OS and browser.
  // Nothing is emulated or corrected.
  async function readPaletteState(page) {
    const installed = await changeContrast("Read");
    const canvas = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "CanvasText";
      probe.style.backgroundColor = "Canvas";
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const colors = {
        forced: window.matchMedia("(forced-colors: active)").matches,
        text: style.color,
        background: style.backgroundColor,
      };
      probe.remove();
      return colors;
    });
    return {
      osActive: installed.active,
      osBackground: colorRef(installed.window),
      osText: colorRef(installed.windowText),
      browserActive: canvas.forced,
      browserBackground: rgb(canvas.background).slice(0, 3),
      browserText: rgb(canvas.text).slice(0, 3),
    };
  }

  // Hooks cannot use expect.poll, so this waits with thrown errors instead.
  async function waitForBrowserToFollow(page, windows, palette) {
    const expected = JSON.stringify(followedPaletteState(windows));
    const giveUpAt = Date.now() + paletteFollowTimeout;
    let state;
    do {
      state = JSON.stringify(await readPaletteState(page));
      if (state === expected) return;
      await delay(paletteFollowInterval);
    } while (Date.now() < giveUpAt);
    throw new Error(
      `The browser did not follow the installed ${palette} palette within ${paletteFollowTimeout / 1000} seconds. Expected ${expected}, last read ${state}`,
    );
  }

  // Applies an installed Windows contrast palette, opens a headed Chromium
  // page that follows it, runs `check`, then closes the browser and restores
  // the original theme. Test and cleanup failures are all reported.
  async function withInstalledPalette(palette, check, contextOptions = {}) {
    let browser;
    const errors = [];
    try {
      const windows = await changeContrast("Apply", palette);
      expect(windows).toMatchObject({ active: true, palette });
      browser = await chromium.launch({ headless: false });
      const page = await openFollowingPage(browser, contextOptions);
      await check({ page, windows });
    } catch (error) {
      errors.push(error);
    } finally {
      await closeAndRestore(browser, errors);
    }
    throwFailures(errors, "Windows contrast test and cleanup failures");
  }

  // Loads the fixture page for `variant` and its `options`.
  function openVariant(page, variant, options = {}) {
    return openFixturePage(page, server.url, { variant, ...options });
  }

  // Waits until the OS still has the applied palette and forced colors is
  // active with the browser's Canvas/CanvasText equal to the installed
  // Windows window/windowText colors, then checks the palette itself. No
  // emulation or palette correction is performed.
  async function expectBrowserFollowsPalette(page, windows, palette) {
    await expect
      .poll(() => readPaletteState(page), {
        timeout: paletteFollowTimeout,
        interval: paletteFollowInterval,
      })
      .toEqual(followedPaletteState(windows));
    expectPaletteContrast(windows, palette);
  }

  // Opens `variant` under `palette` once the browser follows it, then runs
  // `check` on its page. Optional `contextOptions` extend the following
  // context's, and `preparePage` runs before the fixture loads.
  function withVariantInPalette(
    palette,
    variant,
    check,
    { contextOptions, preparePage } = {},
  ) {
    return withInstalledPalette(
      palette,
      async ({ page, windows }) => {
        await preparePage?.(page);
        await openVariant(page, variant);
        await expectBrowserFollowsPalette(page, windows, palette);
        await check(page);
      },
      contextOptions,
    );
  }

  return {
    // The fixture server's origin.
    get origin() {
      return server.url;
    },

    session,

    withInstalledPalette,
    openVariant,
    expectBrowserFollowsPalette,
    withVariantInPalette,

    // Applies `palette` for the shared session and opens its headed page,
    // runs `prepare` on it (a hook-safe page load, for example) and waits for
    // the browser to follow the palette. Failures are thrown errors, so this
    // can run in a beforeAll hook.
    async installPalette(palette, { contextOptions = {}, prepare } = {}) {
      const windows = await changeContrast("Apply", palette);
      if (windows?.active !== true || windows.palette !== palette) {
        throw new Error(
          `Windows did not apply the ${palette} contrast palette: ${JSON.stringify(windows)}`,
        );
      }
      session.browser = await chromium.launch({ headless: false });
      session.page = await openFollowingPage(session.browser, contextOptions);
      await prepare?.(session.page);
      await waitForBrowserToFollow(session.page, windows, palette);
      session.palette = palette;
      session.windows = windows;
    },

    // Closes the shared session's browser and restores the original theme.
    // Runs even when installPalette failed part way, and reports every
    // cleanup failure.
    async restorePalette() {
      const { browser } = session;
      session.browser = null;
      session.page = null;
      session.palette = null;
      session.windows = null;
      const errors = [];
      await closeAndRestore(browser, errors);
      throwFailures(errors, "Windows contrast cleanup failures");
    },

    // Reads once where installPalette already waited for the browser to
    // follow: forced colors is active, the browser's Canvas/CanvasText equal
    // the installed Windows window/windowText colors, and the palette has the
    // expected polarity and at least 4.5:1 contrast.
    async expectBrowserStillFollowsPalette(page, windows, palette) {
      expect(await readPaletteState(page)).toEqual(
        followedPaletteState(windows),
      );
      expectPaletteContrast(windows, palette);
    },
  };
}
