import { expect } from "vitest";
import { PNG } from "pngjs";

// Pixel helpers take the page or a decoded PNG first. The exception is the
// before-and-after comparisons, such as expectPaintedFocus, which take the two
// screenshots' bytes first.

// A screenshot of `clip` with one image pixel per CSS pixel. Tests under
// Chromium tab zoom pass their own capture to helpers that accept one,
// because Playwright's clip ignores the zoom factor.
export const capture = (page, clip) => page.screenshot({ clip, scale: "css" });

// Applies the CSS `css` to the page and to every open shadow root in it, so
// a style that hides paint before a capture also reaches a web component's
// content, which document style sheets do not. Each shadow root adopts the
// sheet after its own, as the document's style tag follows the page's.
// Returns a function that removes the style everywhere.
export async function addPageStyle(page, css) {
  const style = await page.addStyleTag({ content: css });
  const adopted = await page.evaluateHandle((content) => {
    const sheet = new window.CSSStyleSheet();
    sheet.replaceSync(content);
    const roots = [];
    const visit = (root) => {
      for (const element of root.querySelectorAll("*")) {
        const shadow = element.shadowRoot;
        if (!shadow) continue;
        shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
        roots.push(shadow);
        visit(shadow);
      }
    };
    visit(document);
    return { sheet, roots };
  }, css);
  return async () => {
    await style.evaluate((element) => element.remove());
    await adopted.evaluate(({ sheet, roots }) => {
      for (const root of roots)
        root.adoptedStyleSheets = root.adoptedStyleSheets.filter(
          (other) => other !== sheet,
        );
    });
    await adopted.dispose();
  };
}

// The viewport with every outline hidden: the baseline before focus moves.
// Adjacent stacked links overlap their outlines, so a screenshot with the
// previous control's outline would hide part of the next one's.
export async function unfocusedShot(page) {
  const removeStyle = await addPageStyle(
    page,
    "*, *::before, *::after { outline-style: none !important; }",
  );
  const bytes = await capture(page);
  await removeStyle();
  return bytes;
}

// capture for a page under Chromium tab zoom: grabs the viewport at device
// resolution through CDP and samples the center of each CSS pixel in `clip`,
// giving one image pixel per CSS pixel. Crops are rounded outward, so a sample
// up to 1px past the viewport edge reads the edge pixel.
export async function zoomedCapture(page, clip) {
  const ratio = await page.evaluate(() => window.devicePixelRatio);
  const session = await page.context().newCDPSession(page);
  let data;
  try {
    ({ data } = await session.send("Page.captureScreenshot", {
      format: "png",
    }));
  } finally {
    await session.detach();
  }
  const full = PNG.sync.read(Buffer.from(data, "base64"));
  const source = (position, size) => {
    const pixel = Math.floor(position * ratio);
    expect(
      pixel >= 0 && pixel < size + ratio,
      "Zoomed capture must stay inside the viewport",
    ).toBe(true);
    return Math.min(pixel, size - 1);
  };
  const image = new PNG({ width: clip.width, height: clip.height });
  for (let y = 0; y < clip.height; y += 1)
    for (let x = 0; x < clip.width; x += 1) {
      const offset =
        (source(clip.y + y + 0.5, full.height) * full.width +
          source(clip.x + x + 0.5, full.width)) *
        4;
      full.data.copy(image.data, (y * clip.width + x) * 4, offset, offset + 4);
    }
  return PNG.sync.write(image);
}

// A screenshot of `clip`, given in CSS pixels, at the device resolution of a
// page under Chromium tab zoom. zoomedCapture samples one pixel per CSS pixel,
// which at 125% or 175% skips device rows and can drop a one-row underscore.
// The crop is rounded inward, so a fractional border pixel stays out of it.
export async function deviceCapture(page, clip) {
  const ratio = await page.evaluate(() => window.devicePixelRatio);
  const session = await page.context().newCDPSession(page);
  let data;
  try {
    ({ data } = await session.send("Page.captureScreenshot", {
      format: "png",
    }));
  } finally {
    await session.detach();
  }
  const full = PNG.sync.read(Buffer.from(data, "base64"));
  const left = Math.ceil(clip.x * ratio);
  const top = Math.ceil(clip.y * ratio);
  const width = Math.floor((clip.x + clip.width) * ratio) - left;
  const height = Math.floor((clip.y + clip.height) * ratio) - top;
  const image = new PNG({ width, height });
  PNG.bitblt(full, image, left, top, width, height, 0, 0);
  return PNG.sync.write(image);
}

// The whole page without tab zoom, as a decoded PNG `screenshot` at device
// resolution with its scale, `pixelsPerCssPixel`: the form capturePageAtZoom
// returns, so helpers can take either.
export async function capturePage(page) {
  const screenshot = PNG.sync.read(
    await page.screenshot({ fullPage: true, scale: "device" }),
  );
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  return { screenshot, pixelsPerCssPixel: screenshot.width / width };
}

// The whole page under Chromium tab zoom, as a decoded PNG `screenshot` with
// its scale, `pixelsPerCssPixel`. Playwright's page screenshot ignores the
// zoom and captures only the top-left part of the page; Chromium's own
// capture takes a clip in zoomed pixels, so this clips the whole CSS page
// scaled by the zoom factor. A page too tall for one capture is taken in
// bands: `top` and `height`, in CSS pixels, select one, and the result also
// gives the band's `top` and the page's `pageHeight` in CSS pixels.
export async function capturePageAtZoom(page, { top = 0, height } = {}) {
  const session = await page.context().newCDPSession(page);
  try {
    const { cssContentSize, cssVisualViewport } = await session.send(
      "Page.getLayoutMetrics",
    );
    const { zoom } = cssVisualViewport;
    const bandHeight = Math.min(
      height ?? cssContentSize.height,
      cssContentSize.height - top,
    );
    // Chromium never answers a capture with a negative clip height and
    // rejects one of zero.
    if (bandHeight <= 0)
      throw new Error(
        `No band of the ${cssContentSize.height}px page starts at ${top}px`,
      );
    const { data } = await session.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: {
        x: 0,
        y: top * zoom,
        width: cssContentSize.width * zoom,
        height: bandHeight * zoom,
        scale: 1,
      },
    });
    const screenshot = PNG.sync.read(Buffer.from(data, "base64"));
    return {
      screenshot,
      pixelsPerCssPixel: screenshot.width / cssContentSize.width,
      top,
      pageHeight: cssContentSize.height,
    };
  } finally {
    await session.detach();
  }
}

// The [red, green, blue] channels of the decoded PNG pixel nearest (x, y).
export function pixelAt(png, x, y) {
  const offset = (Math.round(y) * png.width + Math.round(x)) * 4;
  return [...png.data.subarray(offset, offset + 3)];
}

// Whether every red, green and blue channel of `first` is within `tolerance`
// of `second`. Alpha is ignored. The default absorbs antialiasing and color
// rounding between screenshots.
export const colorsMatch = (first, second, tolerance = 2) =>
  [0, 1, 2].every(
    (index) => Math.abs(first[index] - second[index]) <= tolerance,
  );

// The most frequent exact color, so one antialiased pixel cannot stand in for
// the surface beside it.
export function mostFrequent(colors) {
  expect(colors.length, "Expected at least one sampled color").toBeGreaterThan(
    0,
  );
  const counts = new Map();
  for (const color of colors) {
    const key = color.slice(0, 3).join(",");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const [key] = [...counts].sort((first, second) => second[1] - first[1])[0];
  return key.split(",").map(Number);
}

// Inspect screenshots immediately in the running test. No baseline images or
// later interpretation: all four sides must gain pixels of the focus color.
export function expectPaintedFocus(beforeBytes, afterBytes, color) {
  const before = PNG.sync.read(beforeBytes);
  const after = PNG.sync.read(afterBytes);
  expect([after.width, after.height]).toEqual([before.width, before.height]);
  const pixels = [];
  for (let y = 0; y < after.height; y += 1) {
    for (let x = 0; x < after.width; x += 1) {
      if (
        colorsMatch(pixelAt(after, x, y), color) &&
        !colorsMatch(pixelAt(before, x, y), color)
      )
        pixels.push({ x, y });
    }
  }
  expect(
    pixels.length,
    "Keyboard focus must paint visible pixels",
  ).toBeGreaterThan(20);
  const left = Math.min(...pixels.map(({ x }) => x));
  const right = Math.max(...pixels.map(({ x }) => x));
  const top = Math.min(...pixels.map(({ y }) => y));
  const bottom = Math.max(...pixels.map(({ y }) => y));
  expect(right - left).toBeGreaterThan(15);
  expect(bottom - top).toBeGreaterThan(15);
  for (const [edge, count] of Object.entries({
    top: pixels.filter(({ y }) => y <= top + 1).length,
    bottom: pixels.filter(({ y }) => y >= bottom - 1).length,
    left: pixels.filter(({ x }) => x <= left + 1).length,
    right: pixels.filter(({ x }) => x >= right - 1).length,
  }))
    expect(
      count,
      `${edge} edge of the focus ring must be painted`,
    ).toBeGreaterThan(8);
  // Clipped top/bottom strokes can supply several pixels at the leftmost x
  // without there being a left edge. Require an uninterrupted middle section
  // on every side, away from rounded/antialiased corners.
  const middle = (start, end) =>
    Array.from(
      { length: Math.floor((end - start) / 3) + 1 },
      (_, index) => Math.ceil(start + (end - start) / 3) + index,
    );
  for (const [edge, continuous] of Object.entries({
    left: middle(top, bottom).every((y) =>
      pixels.some((pixel) => pixel.y === y && pixel.x <= left + 1),
    ),
    right: middle(top, bottom).every((y) =>
      pixels.some((pixel) => pixel.y === y && pixel.x >= right - 1),
    ),
    top: middle(left, right).every((x) =>
      pixels.some((pixel) => pixel.x === x && pixel.y <= top + 1),
    ),
    bottom: middle(left, right).every((x) =>
      pixels.some((pixel) => pixel.x === x && pixel.y >= bottom - 1),
    ),
  }))
    expect(
      continuous,
      `${edge} edge of the focus ring must have an unbroken middle`,
    ).toBe(true);
}

// Walks inward from the middle of each crop edge and counts the unbroken run
// of pixels within 2 of `color` per channel, starting at the first match.
// Returns the painted thickness of each side, 0 when none matched.
// The pixels along the middle of each side of `image`, from the edge inward
// to the middle.
function sideLines(image) {
  const middleX = Math.floor(image.width / 2);
  const middleY = Math.floor(image.height / 2);
  const line = (length, point) => Array.from({ length }, (_, i) => point(i));
  return {
    top: line(middleY, (i) => [middleX, i]),
    bottom: line(middleY, (i) => [middleX, image.height - 1 - i]),
    left: line(middleX, (i) => [i, middleY]),
    right: line(middleX, (i) => [image.width - 1 - i, middleY]),
  };
}

export function borderThickness(bytes, color) {
  const image = PNG.sync.read(bytes);
  const matches = (x, y) => colorsMatch(pixelAt(image, x, y), color);
  const run = (points) => {
    const start = points.findIndex(([x, y]) => matches(x, y));
    if (start < 0) return 0;
    const end = points.findIndex(
      ([x, y], index) => index > start && !matches(x, y),
    );
    return (end < 0 ? points.length : end) - start;
  };
  return Object.fromEntries(
    Object.entries(sideLines(image)).map(([side, points]) => [
      side,
      run(points),
    ]),
  );
}

// The first `count` distinct colors along the middle of each side, from the
// edge inward, as CSS text, for a message about a border nobody painted.
export function edgeColors(bytes, count = 3) {
  const image = PNG.sync.read(bytes);
  const describe = (points) => {
    const colors = [];
    for (const [x, y] of points) {
      const color = pixelAt(image, x, y);
      if (!colors.some((seen) => colorsMatch(seen, color))) colors.push(color);
      if (colors.length === count) break;
    }
    return colors.map((color) => `rgb(${color.slice(0, 3).join(", ")})`);
  };
  return Object.fromEntries(
    Object.entries(sideLines(image)).map(([side, points]) => [
      side,
      describe(points),
    ]),
  );
}

// Every side of the field's border, in a borderCrop screenshot, is painted
// `width` px thick in `color`. A failure names the colors each edge painted
// instead, from the edge inward, and ends with `context`, if given, such as
// the state the field was in when its color was read.
export function expectPaintedBorder(bytes, color, width, context = "") {
  const sides = borderThickness(bytes, color);
  const painted = Object.entries(edgeColors(bytes))
    .map(([side, colors]) => `${side} ${colors.join(" then ")}`)
    .join("; ");
  expect(
    sides,
    `Each side of the field border must paint ${width}px of rgb(${color.slice(0, 3).join(", ")}). Painted from each edge: ${painted}${context && `. ${context}`}`,
  ).toEqual({ top: width, bottom: width, left: width, right: width });
}

// The clip around `label`'s box plus `margin` px on each side, at most
// `maxSize` px wide and tall: room for the focus ring of a small control. The
// defaults fit a USWDS checkbox or radio box and its outline; a control wider
// than the cap needs a larger `maxSize` or a crop of its own.
export async function focusCrop(label, { margin = 12, maxSize = 90 } = {}) {
  const bounds = await label.boundingBox();
  expect(bounds).not.toBeNull();
  return {
    x: Math.max(0, Math.floor(bounds.x - margin)),
    y: Math.max(0, Math.floor(bounds.y - margin)),
    width: Math.ceil(Math.min(bounds.width + 2 * margin, maxSize)),
    height: Math.ceil(Math.min(bounds.height + 2 * margin, maxSize)),
  };
}

// The field plus `margin` px on each side. Unlike focusCrop this is not
// capped, so a whole 320 by 160 textarea and all four sides of its ring fit.
// Keep the margin tight: text next to the field, such as a count below it,
// must stay out of border and ring measurements.
export async function fieldCrop(field, margin) {
  const bounds = await field.boundingBox();
  expect(bounds).not.toBeNull();
  const x = Math.max(0, Math.floor(bounds.x - margin));
  const y = Math.max(0, Math.floor(bounds.y - margin));
  return {
    x,
    y,
    width: Math.ceil(bounds.x + bounds.width + margin) - x,
    height: Math.ceil(bounds.y + bounds.height + margin) - y,
  };
}

// The field's border box plus one pixel for edge snapping.
export const borderCrop = (field) => fieldCrop(field, 1);

// The element's box plus 12px on each side, sized from its width and height.
// Unlike focusCrop, it is not capped, so it keeps the whole ring of a wide
// button.
export async function ringCrop(locator) {
  const box = await locator.boundingBox();
  expect(box, "Visual target must be rendered").not.toBeNull();
  return {
    x: Math.max(0, Math.floor(box.x - 12)),
    y: Math.max(0, Math.floor(box.y - 12)),
    width: Math.ceil(box.width + 24),
    height: Math.ceil(box.height + 24),
  };
}

// Wide enough for a 4px focus ring at a 4px offset plus the surface just
// beyond it.
const cropMargin = 12;

// The element's box plus cropMargin, scrolled into view first. Unlike
// focusCrop, a wide element is not capped, so its whole ring is in the image.
async function elementCrop(element) {
  await element.scrollIntoViewIfNeeded();
  const bounds = await element.boundingBox();
  expect(bounds, "Button must be rendered").not.toBeNull();
  const x = Math.max(0, Math.floor(bounds.x - cropMargin));
  const y = Math.max(0, Math.floor(bounds.y - cropMargin));
  return {
    x,
    y,
    width: Math.ceil(bounds.x + bounds.width + cropMargin) - x,
    height: Math.ceil(bounds.y + bounds.height + cropMargin) - y,
  };
}

// A decoded screenshot of the element and its surroundings. `clip` maps page
// points into the image.
export async function elementImage(page, element) {
  const clip = await elementCrop(element);
  return { png: PNG.sync.read(await capture(page, clip)), clip };
}

// The pixel of an elementImage at page point (x, y).
export function pagePixel({ png, clip }, { x, y }) {
  const column = x - clip.x;
  const row = y - clip.y;
  expect(
    column >= 0 && row >= 0 && column < png.width && row < png.height,
    `Sample (${x}, ${y}) must be inside the button image`,
  ).toBe(true);
  return pixelAt(png, column, row);
}
