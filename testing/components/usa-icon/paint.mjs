import { expect } from "vitest";
import { PNG } from "pngjs";
import { contrast, nonTextContrastMinimum, rgb } from "#support/color.mjs";
import {
  capture as captureClip,
  colorsMatch,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";

/**
 * The least contrast with the background that counts a pixel as icon ink,
 * the same rule the table suite uses for its sort icons.
 */
const inkContrast = 1.5;
/** Ink an icon paints at the smallest size the examples use, 1em of 16px. */
const minimumInk = 20;
/**
 * Pixels that reach 3:1 contrast themselves, the icon's solid core, so a few
 * stray dark pixels at the edge of a pale symbol cannot pass. A 16px
 * arrow_forward, the thinnest symbol the examples use, has about 36.
 */
const minimumCore = 10;
/**
 * The band around an icon's box, in px, whose most frequent color is
 * the background the icon sits on. Measured outside the box, because a
 * filled symbol such as check_circle covers most of its own box.
 */
const backgroundBand = 3;

/**
 * The height, in px, of each band a page is captured in under browser zoom.
 * One Chromium capture holds at most 16,384 device pixels a side, and the
 * zoomed gallery is taller: 2,000px is 8,000 device pixels at 400%.
 */
const bandHeight = 2000;
/**
 * How far, in px, each band overlaps the one before: more than the tallest
 * icon, 72px, with its background band on both sides, so every icon lies
 * whole inside some band.
 */
const bandOverlap = 200;

/**
 * The gallery tiles the hover and keyboard focus checks sample, where
 * hovering or focusing all 243 would be too slow: the first, middle and last.
 * Every tile has the same classes, and the idle and zoom paint checks cover
 * every symbol.
 */
export const sampledTiles = [0, 121, 242];

/** The selector for every USWDS icon in the example. */
export const iconSelector = "#icon-example svg.usa-icon";

/** Every USWDS icon in the example, in document order. */
export const exampleIcons = (page) => page.locator(iconSelector);

/**
 * Each icon in `locator`: a label naming its position and sprite symbol, its
 * box in page coordinates and its computed text color, the color its
 * `fill: currentColor` paints.
 */
const iconBoxes = (locator) =>
  locator.evaluateAll((elements) =>
    elements.map((element, index) => {
      const rect = element.getBoundingClientRect();
      const symbol = element
        .querySelector("use")
        ?.getAttribute("href")
        ?.split("#")[1];
      return {
        label: `Icon ${index + 1} (${symbol})`,
        x: rect.x + window.scrollX,
        y: rect.y + window.scrollY,
        width: rect.width,
        height: rect.height,
        color: getComputedStyle(element).color,
      };
    }),
  );

/**
 * The paint of the icon in `box` in `png`, a capture of the page at `scale`
 * image pixels per px whose origin is page point (`originX`,
 * `originY`): the background around the box, the ink inside it (every pixel
 * with at least 1.5:1 contrast with that background), its most contrasting
 * color and its core, the ink pixels that reach 3:1 themselves.
 */
function measureIcon(png, box, { scale = 1, originX = 0, originY = 0 } = {}) {
  const at = (value, origin) => Math.round((value - origin) * scale);
  const left = at(box.x, originX);
  const top = at(box.y, originY);
  const right = at(box.x + box.width, originX);
  const bottom = at(box.y + box.height, originY);
  const band = Math.round(backgroundBand * scale);
  const inside = (x, y) => x >= left && x < right && y >= top && y < bottom;
  const around = [];
  for (let y = Math.max(0, top - band); y < bottom + band; y += 1)
    for (let x = Math.max(0, left - band); x < right + band; x += 1)
      if (!inside(x, y) && x < png.width && y < png.height)
        around.push(pixelAt(png, x, y));
  const background = mostFrequent(around);
  const ink = [];
  for (let y = Math.max(0, top); y < Math.min(bottom, png.height); y += 1)
    for (let x = Math.max(0, left); x < Math.min(right, png.width); x += 1) {
      const color = pixelAt(png, x, y);
      if (contrast(color, background) >= inkContrast) ink.push(color);
    }
  if (ink.length === 0) return { background, ink: 0, core: 0 };
  const color = ink.reduce((best, pixel) =>
    contrast(pixel, background) > contrast(best, background) ? pixel : best,
  );
  return {
    background,
    color,
    ratio: contrast(color, background),
    ink: ink.length,
    core: ink.filter(
      (pixel) => contrast(pixel, background) >= nonTextContrastMinimum,
    ).length,
  };
}

/**
 * Scenario: measure the icon in `box` from a capture of the page.
 * Expected: it paints its symbol, at least 20 ink pixels, with at least 3:1
 * contrast with the background around it, in a core of at least 10 pixels
 * that reach 3:1 themselves. With `textColor`, its strongest ink is also its
 * own computed text color, so the icon follows whatever color its text
 * takes, a forced palette's included.
 */
function expectIconPaint(measured, box, { textColor = false } = {}) {
  expect(
    measured.ink,
    `${box.label} must paint visible pixels`,
  ).toBeGreaterThanOrEqual(minimumInk);
  expect(
    measured.ratio,
    `${box.label} rgb(${measured.color.join(", ")}) on rgb(${measured.background.join(", ")})`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  expect(
    measured.core,
    `${box.label} must have a solid core at 3:1`,
  ).toBeGreaterThanOrEqual(minimumCore);
  if (textColor)
    expect(
      colorsMatch(measured.color, rgb(box.color)),
      `${box.label} must paint in its text color ${box.color}, not rgb(${measured.color.join(", ")})`,
    ).toBe(true);
}

/**
 * A full-page screenshot with one image pixel per px. It ignores the band a
 * banded capture asks for and returns the whole page as one band.
 */
async function capturePage(page) {
  const screenshot = PNG.sync.read(
    await page.screenshot({ fullPage: true, scale: "css" }),
  );
  return {
    screenshot,
    pixelsPerCssPixel: 1,
    top: 0,
    pageHeight: screenshot.height,
  };
}

/**
 * Every icon in the example, `count` of them, paints its symbol with at least
 * 3:1 contrast with the background around it (and, with `textColor`, in its
 * own text color), measured from captures of the whole page. `capture` takes
 * the page and a band `{ top, height }` in px and returns a decoded PNG of
 * that band, its scale, its `top` and the page's `pageHeight`, as
 * `capturePageAtZoom` from `#support/pixels.mjs` does under browser zoom. Each
 * icon is measured in the first band that holds it and its background band
 * whole, and the last band is the one whose request reaches the foot of the
 * page: a zoomed capture rounds its band to whole device pixels, so its image
 * can end a fraction of a px short of the page, as the standalone example's
 * 698px page captured at 125% ends at 697.6px in the Linux container. The
 * boxes are read after each capture: in the Linux container, Chromium lays
 * the sizes story's `code` out in WenQuanYi Zen Hei Mono, then a full-page
 * capture lays it out again in Liberation Mono, 29px wider, which moves the
 * icon column 23px.
 */
export async function expectIconsPainted(
  page,
  { count, textColor = false, capture = capturePage },
) {
  expect(await exampleIcons(page).count(), "Icons").toBe(count);
  const measured = new Set();
  for (let top = 0; ; top += bandHeight - bandOverlap) {
    const band = await capture(page, { top, height: bandHeight });
    const bottom = band.top + band.screenshot.height / band.pixelsPerCssPixel;
    for (const box of await iconBoxes(exampleIcons(page)))
      if (
        !measured.has(box.label) &&
        box.y - backgroundBand >= band.top &&
        box.y + box.height + backgroundBand <= bottom
      ) {
        expectIconPaint(
          measureIcon(band.screenshot, box, {
            scale: band.pixelsPerCssPixel,
            originY: band.top,
          }),
          box,
          { textColor },
        );
        measured.add(box.label);
      }
    if (bottom >= band.pageHeight || top + bandHeight >= band.pageHeight) break;
  }
  expect(measured.size, "Icons measured").toBe(count);
}

/**
 * Icon `index` of the example paints its symbol with at least 3:1 contrast
 * with the background around it, measured from a screenshot of just that
 * icon and its surroundings, so the pointer can rest on it. Leaves the page
 * scrolled to the icon. `options` are those of the full-page check.
 */
export async function expectIconPainted(page, index, options = {}) {
  const icons = exampleIcons(page);
  await icons.nth(index).scrollIntoViewIfNeeded();
  const box = (await iconBoxes(icons))[index];
  const scroll = await page.evaluate(() => ({
    x: window.scrollX,
    y: window.scrollY,
  }));
  const clip = {
    x: Math.floor(box.x - scroll.x - backgroundBand),
    y: Math.floor(box.y - scroll.y - backgroundBand),
    width: Math.ceil(box.width + backgroundBand * 2) + 1,
    height: Math.ceil(box.height + backgroundBand * 2) + 1,
  };
  const png = PNG.sync.read(await captureClip(page, clip));
  expectIconPaint(
    measureIcon(png, box, {
      originX: scroll.x + clip.x,
      originY: scroll.y + clip.y,
    }),
    box,
    options,
  );
}
