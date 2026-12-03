import { afterAll, beforeAll, expect, inject } from "vitest";
import { chromium, devices, webkit } from "playwright";
import { newIsolatedContext, openFixturePage } from "./isolation.mjs";

// The touch project's emulated phone: Pixel 7 in Chromium, iPhone 13 in WebKit.
const device = inject("touchDevice");

// Chromium keeps only the last --disable-features switch, so this repeats the
// list Playwright passes (chromiumSwitches.ts in playwright-core) and adds
// OverscrollHistoryNavigation, the back and forward swipe. The list is that of
// the Playwright version below; with another version installed,
// touch.unit.test.mjs fails until both are updated to it.
export const listedPlaywrightVersion = "1.63.0";
const chromiumDisabledFeatures = [
  "AvoidUnnecessaryBeforeUnloadCheckSync",
  "DestroyProfileOnBrowserClose",
  "DialMediaRouteProvider",
  "GlobalMediaControls",
  "HttpsUpgrades",
  "LensOverlay",
  "MediaRouter",
  "PaintHolding",
  "ThirdPartyStoragePartitioning",
  "BlockOriginHeaderModificationOnRedirect",
  "Translate",
  "AutoDeElevate",
  "OptimizationHints",
  "msForceBrowserSignIn",
  "msEdgeUpdateLaunchServicesPreferredVersion",
  "OverscrollHistoryNavigation",
];

// One browser and fixture server per test file. Returns
// `withDevicePage(variant, run)`, which opens `variant` in a fresh isolated
// context of the emulated device, returns what `run(page)` returns and closes
// the context. Playwright actions wait at most 5 seconds, as in the browser
// projects. Optional `contextOptions` extend the device's, and `preparePage`
// runs before the fixture loads. Chromium runs in new headless mode, because
// on Linux its headless shell sends a mouse event at the resting pointer after
// each tap, which no phone does. It also runs without desktop Chrome's back
// and forward swipe: on Linux a sideways drag that nothing scrolls starts the
// swipe, and when the fling after the drag turns too far up or down, the swipe
// ends but still swallows the fling's scroll updates. The fling then runs on
// for about 2 seconds, and Chromium drops the next tap as the one that stops
// it. A phone ends that fling at once.
export function useDeviceBrowser({
  startFixtureServer,
  contextOptions = {},
  preparePage = async () => {},
}) {
  let browser;
  let server;

  beforeAll(async () => {
    server = await startFixtureServer();
    browser =
      inject("browserName") === "chromium"
        ? await chromium.launch({
            channel: "chromium",
            args: [`--disable-features=${chromiumDisabledFeatures.join(",")}`],
          })
        : await webkit.launch();
  });
  afterAll(async () => {
    try {
      await browser?.close();
    } finally {
      await server?.close();
    }
  });

  return async function withDevicePage(variant, run) {
    const context = await newIsolatedContext(browser, server.url, {
      ...devices[device],
      ...contextOptions,
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      await preparePage(page);
      await openFixturePage(page, server.url, { variant });
      return await run(page);
    } finally {
      await context.close();
    }
  };
}

// Turns the device's portrait viewport to landscape.
export async function rotateToLandscape(page) {
  const { width, height } = devices[device].viewport;
  await page.setViewportSize({ width: height, height: width });
}

export const isOrientation = (page, orientation) =>
  page.evaluate(
    (query) => window.matchMedia(query).matches,
    `(orientation: ${orientation})`,
  );

// The center of `locator`, rounded to whole pixels, which must hit it, hit
// tested in its own root so a target in an open shadow root counts. The
// locator is scrolled into view first unless `scroll` is false, for a target
// whose scrolling the test controls. With `line`, the center is that of the
// locator's box on that line, counted from 0, for an inline target that wraps
// and so may not cover the center of its bounding box.
export async function centerOf(locator, { scroll = true, line } = {}) {
  if (scroll) await locator.scrollIntoViewIfNeeded();
  const box =
    line === undefined
      ? await locator.boundingBox()
      : await locator.evaluate((element, index) => {
          const rect = element.getClientRects()[index];
          return rect
            ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
            : null;
        }, line);
  expect(box, "The touch target must be rendered").not.toBeNull();
  const point = {
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
  };
  expect(
    await locator.evaluate(
      (element, { x, y }) =>
        element.contains(element.getRootNode().elementFromPoint(x, y)),
      point,
    ),
    "The touch point must hit the target",
  ).toBe(true);
  return point;
}

// A point at the viewport's left edge, level with `point`, which must hit
// nothing matching `selector`: where a touch moves to leave its target.
export async function pointOutside(page, point, selector) {
  const outside = { x: 1, y: point.y };
  expect(
    await page.evaluate(
      ({ x, y, target }) =>
        document.elementFromPoint(x, y)?.closest(target) === null,
      { ...outside, target: selector },
    ),
    `The point outside must be off ${selector}`,
  ).toBe(true);
  return outside;
}

let recorders = 0;

// Records every touch event of `types` from now on, in the capture phase and
// passively, as `{ type, trusted, count, x, y }`: `count` is the fingers
// still down, x and y the changed touch's point. With `describe`, each event
// also has a `target` describing the touched element, inside an open shadow
// root when it is in one, or its closest match for `within` in that root
// (null when nothing matches): "text" is its trimmed text, a function
// `(element) => value` runs in the page, and any other string names an
// attribute. Returns `events()`, `count()` and `clear()`, which forgets the
// events so far.
export async function recordTouches(
  page,
  { types = ["touchstart"], within, describe } = {},
) {
  recorders += 1;
  const key = `recordedTouches${recorders}`;
  const describeTarget =
    typeof describe === "function"
      ? String(describe)
      : describe === "text"
        ? "(element) => element.textContent.trim()"
        : describe
          ? `(element) => element.getAttribute(${JSON.stringify(describe)})`
          : "null";
  const install = (options, targetOf) => {
    window[options.key] = [];
    for (const type of options.types)
      document.addEventListener(
        type,
        (event) => {
          const recorded = {
            type,
            trusted: event.isTrusted,
            count: event.touches.length,
            x: event.changedTouches[0]?.clientX ?? null,
            y: event.changedTouches[0]?.clientY ?? null,
          };
          if (targetOf) {
            const touched = event.composedPath()[0];
            const element = options.within
              ? touched.closest(options.within)
              : touched;
            recorded.target = element ? targetOf(element) : null;
          }
          window[options.key].push(recorded);
        },
        { capture: true, passive: true },
      );
  };
  await page.evaluate(
    `(${install})(${JSON.stringify({ key, types, within })}, ${describeTarget})`,
  );
  return {
    events: () => page.evaluate((name) => window[name], key),
    count: () => page.evaluate((name) => window[name].length, key),
    clear: () =>
      page.evaluate((name) => {
        window[name] = [];
      }, key),
  };
}

// Playwright's touchscreen exposes tap only, so Chromium CDP dispatches the
// separate trusted touch phases. Returns `touch(type, point)`, which sends one
// phase ("touchStart", "touchMove", "touchEnd" or "touchCancel") for a single
// finger at `point`, rounded to whole pixels, or for no finger without one.
export async function cdpTouch(page) {
  const session = await page.context().newCDPSession(page);
  return (type, point) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: point
        ? [{ x: Math.round(point.x), y: Math.round(point.y), id: 1 }]
        : [],
    });
}
