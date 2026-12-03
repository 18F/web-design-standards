import { expect } from "vitest";

// The desktop context browser tests start from.
export const desktopContext = {
  viewport: { width: 1280, height: 900 },
  locale: "en-US",
  reducedMotion: "reduce",
};

// Rejects every request outside `origin`, so no external resource can affect
// a test.
export const isolate = (context, origin) =>
  context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );

// A fresh context of `browser` that reaches only `origin`, so no focus,
// storage or route state crosses between tests.
export async function newIsolatedContext(
  browser,
  origin,
  contextOptions = desktopContext,
) {
  const context = await browser.newContext(contextOptions);
  await isolate(context, origin);
  return context;
}

// The URL of the fixture page for `query` (a variant and its options) on the
// fixture server at `origin`.
export const fixtureUrl = (origin, query) =>
  `${origin}/?${new URLSearchParams(query)}`;

// Loads the fixture page for `query` (a variant and its options), fails unless
// it loads, and waits for its web fonts.
export async function openFixturePage(page, origin, query) {
  const response = await page.goto(fixtureUrl(origin, query));
  expect(response.status(), "Fixture must load successfully").toBe(200);
  await page.evaluate(() => document.fonts.ready);
}

// Resolves after a style and layout pass and every font face it requested.
// The browser loads a face only once text needs it, and openFixturePage waits
// only for the faces the loaded page uses, so text that typing, opening or
// focus reveals can still be laid out in a fallback face. Run it before
// measuring geometry or paint after such a change.
export const fontsSettled = (page) =>
  page.evaluate(() => {
    void document.body.offsetHeight;
    return document.fonts.ready;
  });

// Resolves after `count` animation frames, so a click, submit or state change
// that the last input queued has run.
export const nextFrames = (page, count = 2) =>
  page.evaluate(async (frames) => {
    for (let frame = 0; frame < frames; frame += 1)
      await new Promise(window.requestAnimationFrame);
  }, count);

// Installs the page clock at a fixed instant and pauses it one second later.
// Call it before navigation, so every timer on the page fires only when a
// test calls page.clock.runFor, and the page reads the same date on every run.
export async function pauseClock(page) {
  const start = Date.parse("2026-06-15T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(start + 1000);
}

// A scroll has ended when the scroll position has not moved for this many
// animation frames. A smooth scroll moves it every frame until it arrives,
// so ten still frames (about 170ms) cannot fall between two steps of it.
const settledFrames = 10;

// Waits at the source for a smooth scroll to end: polls window.scrollY, or
// the scrollLeft of the element `scroller` locates, once per animation frame
// until it stays put. Returns the settled position.
export const settleScroll = async (page, scroller) =>
  page.evaluate(
    async ([frames, element]) => {
      const position = () => (element ? element.scrollLeft : window.scrollY);
      let last = Number.NaN;
      let still = 0;
      while (still < frames) {
        await new Promise(window.requestAnimationFrame);
        if (position() === last) still += 1;
        else {
          still = 0;
          last = position();
        }
      }
      return last;
    },
    [settledFrames, scroller ? await scroller.elementHandle() : null],
  );

// Resolves once every image that `locator`'s element and its descendants,
// including those in open shadow roots, draw as a CSS background or mask, on
// themselves or their ::before and ::after, has loaded and decoded, and a
// frame has painted it. The browser loads a CSS image, even a data: URL, only
// once a state change first shows it, and until a mask image loads it hides
// its whole layer, so a screenshot taken right after opening a control can
// miss its icon. Run it before capturing paint that a click, keypress or
// forced colors first reveals. The fixture server sends no-store, so each
// image is fetched again, after the page's own request to the same server.
// One that fails to decode is left to the paint check to report.
export async function imagesSettled(locator) {
  await locator.evaluate(async (root) => {
    const urls = new Set();
    const visit = (element) => {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        for (const value of [style.backgroundImage, style.maskImage])
          for (const [, url] of (value ?? "").matchAll(/url\("?([^")]+)"?\)/g))
            urls.add(url);
      }
      for (const child of [
        ...element.children,
        ...(element.shadowRoot?.children ?? []),
      ])
        visit(child);
    };
    visit(root);
    await Promise.allSettled(
      [...urls].map((url) => {
        const image = new window.Image();
        image.src = url;
        return image.decode();
      }),
    );
  });
  await nextFrames(locator.page());
}
