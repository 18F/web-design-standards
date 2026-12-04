import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  composite,
  contrast,
  nonTextContrastMinimum,
  paintedBorder,
  rgb,
  textContrastMinimum,
} from "#support/color.mjs";
import {
  capture,
  colorsMatch,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";
import { selectLocator, tabToSelect } from "#components/usa-select/select.mjs";

/**
 * USWDS reserves this much padding on the right of the single select for its
 * arrow, units(4). Under forced colors it removes the padding and the
 * browser draws its own arrow in the same place.
 */
const arrowArea = 32;

const cssColor = (color) => `rgb(${color.slice(0, 3).join(", ")})`;

/**
 * The select's box inside its border, in viewport pixels rounded inward,
 * with its right padding width.
 */
async function innerBox(select) {
  await select.scrollIntoViewIfNeeded();
  const bounds = await select.boundingBox();
  expect(bounds, "Select bounds").not.toBeNull();
  const border = await select.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      left: Number.parseFloat(style.borderLeftWidth),
      right: Number.parseFloat(style.borderRightWidth),
      top: Number.parseFloat(style.borderTopWidth),
      bottom: Number.parseFloat(style.borderBottomWidth),
      paddingRight: Number.parseFloat(style.paddingRight),
    };
  });
  const x = Math.ceil(bounds.x + border.left);
  const y = Math.ceil(bounds.y + border.top);
  return {
    x,
    y,
    width: Math.floor(bounds.x + bounds.width - border.right) - x,
    height: Math.floor(bounds.y + bounds.height - border.bottom) - y,
    paddingRight: border.paddingRight,
  };
}

/** The color of every pixel of a PNG screenshot, row by row. */
function pixelsOf(bytes) {
  const image = PNG.sync.read(bytes);
  const pixels = [];
  for (let y = 0; y < image.height; y += 1)
    for (let x = 0; x < image.width; x += 1) pixels.push(pixelAt(image, x, y));
  return pixels;
}

/**
 * The select's text and fill colors over the page. The single select paints
 * its arrow as a background image, which solidColors rejects, so its value
 * is measured against its own opaque fill.
 */
export async function valueColors(page) {
  const { color, fill } = await selectLocator(page).evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, fill: style.backgroundColor };
  });
  expect(rgb(fill)[3], `The select fill ${fill} must be opaque`).toBe(1);
  const background = rgb(fill).slice(0, 3);
  return { foreground: composite(rgb(color), background), background };
}

/**
 * The select's text keeps at least 4.5:1 contrast with the fill while the
 * select has focus. Firefox focus makes the text transparent and repaints it
 * as a black text shadow, so computed colors cannot tell. Every pixel of the
 * unfocused text that contrasts 4.5:1 with the fill must still do so after
 * Tab moves focus to the select. The crop is the text area left of the arrow.
 */
export async function expectFocusedTextPainted(page) {
  const select = selectLocator(page);
  await select.evaluate((element) => element.blur());
  const box = await innerBox(select);
  const clip = {
    x: box.x,
    y: box.y,
    width: box.width - Math.ceil(box.paddingRight),
    height: box.height,
  };
  const ink = (bytes) => {
    const pixels = pixelsOf(bytes);
    const fill = mostFrequent(pixels);
    return pixels.map((color) => contrast(color, fill) >= textContrastMinimum);
  };
  const blurred = ink(await capture(page, clip));
  await tabToSelect(page);
  const focused = ink(await capture(page, clip));
  const text = blurred.filter(Boolean).length;
  expect(text, "The unfocused select must paint text pixels").toBeGreaterThan(
    20,
  );
  const lost = blurred.filter(
    (painted, index) => painted && !focused[index],
  ).length;
  expect(
    lost,
    `The select text must keep ${textContrastMinimum}:1 while focused: ${lost} of ${text} text pixels lost it`,
  ).toBe(0);
}

/**
 * A color the arrow's stroke paints repeats at least this often; an
 * antialiased edge color is rarer.
 */
const arrowStrokeMinimum = 4;

/**
 * The arrow painted in the rightmost 32px inside the border contrasts at
 * least 3:1 with the fill, the most frequent color there. The arrow is the
 * color painted at least `arrowStrokeMinimum` times with the most contrast
 * against the fill: under a Windows palette the browser's own arrow sits on a
 * button face of its own, which is more frequent than the arrow, and an
 * antialiased edge contrasts less than the stroke.
 */
export async function expectArrowContrast(page) {
  const select = selectLocator(page);
  await select.evaluate((element) => element.blur());
  const box = await innerBox(select);
  const pixels = pixelsOf(
    await capture(page, {
      x: box.x + box.width - arrowArea,
      y: box.y,
      width: arrowArea,
      height: box.height,
    }),
  );
  const fill = mostFrequent(pixels);
  const others = pixels.filter((color) => !colorsMatch(color, fill));
  expect(others.length, "The arrow must paint visible pixels").toBeGreaterThan(
    20,
  );
  const counts = new Map();
  for (const color of others) {
    const key = color.slice(0, 3).join(",");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const strokes = [...counts]
    .filter(([, pixelCount]) => pixelCount >= arrowStrokeMinimum)
    .map(([key]) => key.split(",").map(Number));
  expect(
    strokes.length,
    `The arrow must paint a color at least ${arrowStrokeMinimum} times`,
  ).toBeGreaterThan(0);
  const stroke = strokes.reduce((best, color) =>
    contrast(color, fill) > contrast(best, fill) ? color : best,
  );
  expect(
    contrast(stroke, fill),
    `The arrow ${cssColor(stroke)} must contrast at least ${nonTextContrastMinimum}:1 with the fill ${cssColor(fill)}. Painted beside the fill: ${strokes.map(cssColor).join(", ")}`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

/**
 * The colors a disabled select can change: its fill and text color, and the
 * painted border.
 */
export async function selectSurfaces(page) {
  const select = selectLocator(page);
  const computed = await select.evaluate((element) => {
    const style = getComputedStyle(element);
    return { fill: style.backgroundColor, text: style.color };
  });
  return {
    fill: rgb(computed.fill),
    text: rgb(computed.text),
    border: (await paintedBorder(page, select)).color,
  };
}
