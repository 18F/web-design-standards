import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  addPageStyle,
  borderCrop,
  capture,
  colorsMatch,
  elementImage,
  expectPaintedBorder,
  expectPaintedFocus,
  fieldCrop,
  mostFrequent,
  pagePixel,
  pixelAt,
  ringCrop,
} from "./pixels.mjs";
import {
  activeMatches,
  expectFocus,
  expectTabThroughLinks,
  isFocused,
} from "./focus.mjs";
import { fontsSettled } from "./isolation.mjs";
import { atEachViewport } from "./rows.mjs";
import { minimumTargetSize } from "./target-size.mjs";
import { focusedText, trimmedText } from "./text.mjs";

// WCAG 2.1 minimum contrast ratios.
// 1.4.3 Contrast (Minimum): text and images of text.
export const textContrastMinimum = 4.5;
// 1.4.3 for large-scale text: at least 24px, or at least 18.66px and bold.
export const largeTextContrastMinimum = 3;
// 1.4.11 Non-text Contrast: component boundaries, state indicators, focus
// rings and meaningful graphics against their adjacent colors.
export const nonTextContrastMinimum = 3;
// 1.4.1 Use of Color, technique G183: two colors whose relative luminances
// differ by 3:1 can be told apart without their hue.
export const lightnessDifferenceMinimum = 3;

const cssColor = (color) =>
  `rgb(${color
    .slice(0, 3)
    .map((channel) => Math.round(channel))
    .join(", ")})`;

export function rgb(value) {
  const parts = value
    .match(/^rgba?\(([^)]+)\)$/)?.[1]
    .split(/[, /]+/)
    .map(Number);
  if (
    !parts ||
    parts.length < 3 ||
    parts.some((part) => !Number.isFinite(part))
  ) {
    throw new Error(`Expected a resolved sRGB color, received ${value}`);
  }
  return [...parts.slice(0, 3), parts[3] ?? 1];
}

export function composite(foreground, background) {
  return foreground
    .slice(0, 3)
    .map(
      (channel, index) =>
        channel * foreground[3] + background[index] * (1 - foreground[3]),
    );
}

export const luminance = (channels) =>
  channels
    .slice(0, 3)
    .map((channel) => channel / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    .reduce(
      (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
      0,
    );

export function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

// These fixtures have solid backgrounds. Fail if a theme changes that assumption
// rather than calculating a contrast ratio against an invented background.
export async function solidColors(locator, pseudo = null) {
  const styles = await locator.evaluate((element, pseudoElement) => {
    const read = (style) => ({
      color: style.color,
      background: style.backgroundColor,
      image: style.backgroundImage,
      opacity: style.opacity,
      filter: style.filter,
      blend: style.mixBlendMode,
      textShadow: style.textShadow,
      visibility: style.visibility,
    });
    const ancestors = [];
    for (let node = element; node; node = node.parentElement) {
      ancestors.unshift(read(getComputedStyle(node)));
    }
    return {
      ancestors,
      target: read(getComputedStyle(element, pseudoElement)),
    };
  }, pseudo);
  for (const style of styles.ancestors) {
    expect(
      style.image,
      "Contrast helper requires solid ancestor backgrounds",
    ).toBe("none");
    expect(style.opacity).toBe("1");
    expect(style.filter).toBe("none");
    expect(style.blend).toBe("normal");
    expect(style.visibility).toBe("visible");
  }
  expect(styles.target.textShadow).toBe("none");
  // A pseudo-element can retain contrasting computed colors while painting
  // nothing. The callers also inspect pixels where a visible symbol or border
  // is part of their claim.
  expect(styles.target.opacity).toBe("1");
  expect(styles.target.filter).toBe("none");
  expect(styles.target.blend).toBe("normal");
  expect(styles.target.visibility).toBe("visible");
  let background = [255, 255, 255];
  for (const style of styles.ancestors)
    background = composite(rgb(style.background), background);
  return {
    foreground: composite(rgb(styles.target.color), background),
    background,
    fill: composite(rgb(styles.target.background), background),
  };
}

// Names an element in failure messages: its text or typed value, otherwise
// its id or class.
const describeText = (locator) =>
  locator.evaluate((element) => {
    const text = element.matches("input, textarea")
      ? element.value || element.placeholder
      : element.innerText;
    return (
      text.trim().replace(/\s+/g, " ").slice(0, 60) ||
      element.id ||
      element.className
    );
  });

// The text of the single element `locator` contrasts at least `minimum`:1
// with its solid background. `state` names the state under test, such as
// "hovered", in the failure message. `colors` replaces the solidColors
// measurement for an element that paints an image behind its text, such as
// an icon, which solidColors rejects.
export async function expectTextContrast(
  locator,
  { minimum = textContrastMinimum, state, colors } = {},
) {
  const { foreground, background } = colors ?? (await solidColors(locator));
  const label = `"${await describeText(locator)}"${state ? ` (${state})` : ""}`;
  expect(
    contrast(foreground, background),
    `${label} must contrast at least ${minimum}:1 with its background: ${cssColor(foreground)} on ${cssColor(background)}`,
  ).toBeGreaterThanOrEqual(minimum);
}

// The entered value of the text input at `input`, or with `placeholder` its
// placeholder, contrasts at least 4.5:1 with the input's solid background.
// Firefox and WebKit report the placeholder color as color(srgb ...), and its
// ::placeholder opacity multiplies the color alpha.
export async function expectInputTextContrast(input, placeholder = false) {
  const colors = await solidColors(input);
  let foreground = colors.foreground;
  if (placeholder) {
    const pseudo = await input.evaluate((element) => {
      const style = getComputedStyle(element, "::placeholder");
      return { color: style.color, opacity: Number(style.opacity) };
    });
    const srgb = pseudo.color.match(
      /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/,
    );
    const channels = srgb
      ? [
          ...srgb.slice(1, 4).map((channel) => Number(channel) * 255),
          Number(srgb[4] ?? 1),
        ]
      : rgb(pseudo.color);
    foreground = composite(
      [...channels.slice(0, 3), channels[3] * pseudo.opacity],
      colors.background,
    );
  }
  await expectTextContrast(input, {
    state: placeholder ? "placeholder" : "entered value",
    colors: { foreground, background: colors.background },
  });
}

// Pixels a glyph must paint before a field's value counts as shown. A 17px
// word such as "December" paints about 300 such pixels.
const minimumInkPixels = 20;

// The width of a field's value area measured from its content edge, in px.
const valueWidth = 100;

// The left part of the field's content box, where the value starts, clear of
// the arrow a select paints at its right edge.
async function valueCrop(field) {
  const bounds = await field.boundingBox();
  expect(bounds, "Field bounds").not.toBeNull();
  const inset = await field.evaluate((element) => {
    const style = getComputedStyle(element);
    const sum = (...names) =>
      names.reduce((total, name) => total + Number.parseFloat(style[name]), 0);
    return {
      left: sum("borderLeftWidth", "paddingLeft"),
      top: sum("borderTopWidth"),
      bottom: sum("borderBottomWidth"),
    };
  });
  const x = Math.ceil(bounds.x + inset.left);
  const y = Math.ceil(bounds.y + inset.top);
  return {
    x,
    y,
    width: Math.min(valueWidth, Math.floor(bounds.x + bounds.width) - x),
    height: Math.floor(bounds.y + bounds.height - inset.bottom) - y,
  };
}

// The value shown in the field at `field`, a locator, paints glyph pixels
// that contrast at least 4.5:1 with the field's fill, the most frequent color
// in its value area. A field whose text is transparent or matches its fill
// paints none. `screenshot` captures the crop; a page under browser zoom
// passes `zoomedCapture`. Unlike expectInputTextContrast, which compares
// computed colors, this reads screenshot pixels.
export async function expectValuePainted(
  page,
  field,
  { screenshot = capture } = {},
) {
  await fontsSettled(page);
  const image = PNG.sync.read(await screenshot(page, await valueCrop(field)));
  const colors = [];
  for (let y = 0; y < image.height; y += 1)
    for (let x = 0; x < image.width; x += 1) colors.push(pixelAt(image, x, y));
  const fill = mostFrequent(colors);
  const ink = colors.filter(
    (color) => contrast(color, fill) >= textContrastMinimum,
  ).length;
  expect(
    ink,
    `The value must paint pixels with at least ${textContrastMinimum}:1 contrast against rgb(${fill.join(", ")})`,
  ).toBeGreaterThan(minimumInkPixels);
}

// Every element at `locator`, and there are at least `minimumCount`, shows
// text that contrasts at least 4.5:1 with its background. With `largeText`,
// each must show non-empty text, and 24px text or 18.67px bold text needs only
// the large-text minimum; its size and weight join `state` in the message.
export async function expectEachTextContrast(
  locator,
  { state, largeText = false, minimumCount = 1 } = {},
) {
  expect(
    await locator.count(),
    "Elements to check for text contrast",
  ).toBeGreaterThanOrEqual(minimumCount);
  for (const target of await locator.all()) {
    if (!largeText) {
      await expectTextContrast(target, { state });
      continue;
    }
    const { size, weight, text } = await target.evaluate((element) => ({
      size: Number.parseFloat(getComputedStyle(element).fontSize),
      weight: Number.parseFloat(getComputedStyle(element).fontWeight),
      text: (element.matches("input")
        ? element.value
        : element.innerText
      ).trim(),
    }));
    expect(text, `"${await describeText(target)}" must show text`).not.toBe("");
    const minimum =
      size >= 24 || (weight >= 700 && size >= (14 * 96) / 72)
        ? largeTextContrastMinimum
        : textContrastMinimum;
    await expectTextContrast(target, {
      minimum,
      state: `${state}, ${size}px/${weight}`,
    });
  }
}

// The color the visited probe paints, and the probe: a style that paints
// every visited link and its text in that color, so a screenshot shows which
// links the browser renders visited. The ID in :not() outranks the class in a
// fixture's or control's own important :visited rule.
const visitedProbeColor = [255, 0, 255];
const visitedProbe = `:visited:not(#visited-probe), :visited:not(#visited-probe) * { color: ${cssColor(visitedProbeColor)} !important; }`;

// The colors the text inside `element` paints, read from one screenshot of its
// line boxes: the most frequent color is the background, and the text color is
// the pixel with the minimumInkPixels-th strongest contrast against it, so
// neither antialiased edges nor one stray pixel decide it. `strongest` lists
// the colors of the pixels up to that one, `probe` counts the pixels in the
// visited probe's color, and `large` says whether all the text is large: at
// least 24px, or at least 18.67px and bold.
async function paintedText(page, element) {
  await element.scrollIntoViewIfNeeded();
  const { boxes, large } = await element.evaluate((root) => {
    const range = document.createRange();
    const walker = document.createTreeWalker(root, window.NodeFilter.SHOW_TEXT);
    const found = [];
    const sizes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.data.trim()) continue;
      const style = getComputedStyle(node.parentElement);
      const size = Number.parseFloat(style.fontSize);
      const weight = Number.parseFloat(style.fontWeight);
      sizes.push(size >= 24 || (weight >= 700 && size >= (14 * 96) / 72));
      range.selectNodeContents(node);
      for (const { left, top, right, bottom } of range.getClientRects())
        if (right > left && bottom > top)
          found.push({ left, top, right, bottom });
    }
    return { boxes: found, large: sizes.length > 0 && sizes.every(Boolean) };
  });
  expect(
    boxes.length,
    `"${await describeText(element)}" must show text`,
  ).toBeGreaterThan(0);
  const x = Math.floor(Math.min(...boxes.map((box) => box.left)));
  const y = Math.floor(Math.min(...boxes.map((box) => box.top)));
  const clip = {
    x,
    y,
    width: Math.ceil(Math.max(...boxes.map((box) => box.right))) - x,
    height: Math.ceil(Math.max(...boxes.map((box) => box.bottom))) - y,
  };
  const image = PNG.sync.read(await capture(page, clip));
  const colors = [];
  for (let row = 0; row < image.height; row += 1)
    for (let column = 0; column < image.width; column += 1) {
      const pointX = x + column + 0.5;
      const pointY = y + row + 0.5;
      if (
        boxes.some(
          (box) =>
            pointX >= box.left &&
            pointX <= box.right &&
            pointY >= box.top &&
            pointY <= box.bottom,
        )
      )
        colors.push(pixelAt(image, column, row));
    }
  const background = mostFrequent(colors);
  const ink = colors
    .map((color) => ({ color, ratio: contrast(color, background) }))
    .sort((first, second) => second.ratio - first.ratio);
  const strongest = ink.slice(0, minimumInkPixels).map(({ color }) => color);
  return {
    background,
    text: strongest.at(-1),
    strongest,
    probe: colors.filter((color) => colorsMatch(color, visitedProbeColor))
      .length,
    large,
  };
}

// The colors the style sheets give the text inside `link` once it is
// visited. Browsers hide a visited link's colors from scripts, so this reads
// a copy of every rule in which :visited always matches `link` and :link never
// does, with the page's own sheets disabled, then restores them and waits for
// their fonts. Font faces stay out of the copy, whose base URL would break
// their relative sources. Firefox can drop the hover until the pointer next
// moves, so measure paint before calling this.
async function declaredVisitedColors(page, link) {
  const colors = await link.evaluate((element) => {
    const marker = "data-visited-cascade";
    const sheets = [...document.styleSheets].filter((sheet) => !sheet.disabled);
    const rules = [];
    const collect = (list) => {
      for (const rule of list) {
        if (rule instanceof window.CSSImportRule) {
          if (rule.styleSheet) collect(rule.styleSheet.cssRules);
        } else if (!(rule instanceof window.CSSFontFaceRule))
          rules.push(rule.cssText);
      }
    };
    for (const sheet of [...sheets, ...document.adoptedStyleSheets])
      collect(sheet.cssRules);
    const copy = new window.CSSStyleSheet();
    copy.replaceSync(
      rules
        .join("\n")
        .replaceAll(/:visited\b/g, `[${marker}]`)
        .replaceAll(/:link\b/g, `:not([${marker}])`),
    );
    // A copy: the property returns a live array that the assignment below
    // would empty.
    const adopted = [...document.adoptedStyleSheets];
    try {
      for (const sheet of sheets) sheet.disabled = true;
      document.adoptedStyleSheets = [copy];
      element.setAttribute(marker, "");
      const found = new Set();
      const walker = document.createTreeWalker(
        element,
        window.NodeFilter.SHOW_TEXT,
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        if (node.data.trim())
          found.add(getComputedStyle(node.parentElement).color);
      return [...found];
    } finally {
      element.removeAttribute(marker);
      document.adoptedStyleSheets = adopted;
      for (const sheet of sheets) sheet.disabled = false;
    }
  });
  await fontsSettled(page);
  return colors.map(rgb);
}

// Each link at `links`, and there are at least `minimumCount`, shows text that
// contrasts at least 4.5:1 with its background once visited, idle and
// hovered, or 3:1 when all its text is large. A test context keeps no history,
// so each link is replaced by a copy that points at the page itself, which
// every engine renders visited; WebKit does not restyle a link whose href
// changes. A probe style must paint every link before anything is measured,
// and among the strongest pixels of each screenshot's text must be the color
// the :visited rules declare: Linux Chromium antialiases each color channel of
// thin text apart, so fewer than minimumInkPixels pixels may paint it exactly.
// Returns each measurement as { name, state, text, background, ratio }.
export async function expectVisitedTextContrast(
  page,
  links,
  { minimumCount = 1 } = {},
) {
  const count = await links.count();
  expect(count, "Links to visit").toBeGreaterThanOrEqual(minimumCount);
  for (let index = 0; index < count; index += 1)
    await links.nth(index).evaluate((link) => {
      const copy = link.cloneNode(true);
      copy.setAttribute("href", "");
      link.replaceWith(copy);
    });
  await page.mouse.move(0, 0);
  const removeProbe = await addPageStyle(page, visitedProbe);
  for (const link of await links.all()) {
    const message = `"${await describeText(link)}" must render visited once it points at the page itself`;
    await expect
      .poll(async () => (await paintedText(page, link)).probe, { message })
      .toBeGreaterThanOrEqual(minimumInkPixels);
  }
  await removeProbe();
  const measured = [];
  for (const state of ["visited", "visited, hovered"]) {
    for (const link of await links.all()) {
      if (state !== "visited") await link.hover();
      const { text, strongest, background, large } = await paintedText(
        page,
        link,
      );
      const declared = await declaredVisitedColors(page, link);
      const name = await describeText(link);
      const expected = declared.map((color) => composite(color, background));
      expect(
        strongest.some((pixel) =>
          expected.some((color) => colorsMatch(pixel, color)),
        ),
        `"${name}" (${state}) must paint the color its :visited rules declare, ${expected.map(cssColor).join(" or ")}: its strongest pixel paints ${cssColor(strongest[0])}`,
      ).toBe(true);
      const minimum = large ? largeTextContrastMinimum : textContrastMinimum;
      const ratio = contrast(text, background);
      expect(
        ratio,
        `"${name}" (${state}) must contrast at least ${minimum}:1 with its background: ${cssColor(text)} on ${cssColor(background)}`,
      ).toBeGreaterThanOrEqual(minimum);
      measured.push({ name, state, text, background, ratio });
    }
    await page.mouse.move(0, 0);
  }
  return measured;
}

// The element's own CSS border: the computed top border contrasts 3:1 with
// `against`, by default the element's composited background, and is painted
// in that color across most of the middle third of the top edge.
export async function expectBorderContrast(locator, { against } = {}) {
  const name = await describeText(locator);
  const background = against ?? (await solidColors(locator)).background;
  const border = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.borderTopColor,
      style: style.borderTopStyle,
      width: Number.parseFloat(style.borderTopWidth),
    };
  });
  expect(border.style, `"${name}" needs a border stroke`).not.toBe("none");
  expect(border.width, `"${name}" border width`).toBeGreaterThan(0);
  const color = rgb(border.color);
  expect(
    contrast(color, background),
    `"${name}" border ${cssColor(color)} must contrast at least ${nonTextContrastMinimum}:1 with ${cssColor(background)}`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  expect(box, `"${name}" must be rendered`).not.toBeNull();
  // One row more than the border on each side: a fractional top edge can
  // rasterize the stroke a row lower.
  const png = PNG.sync.read(
    await capture(locator.page(), {
      x: Math.floor(box.x),
      y: Math.floor(box.y),
      width: Math.ceil(box.width),
      height: Math.ceil(border.width) + 2,
    }),
  );
  const start = Math.ceil(png.width / 3);
  const end = Math.floor((2 * png.width) / 3);
  let widest = 0;
  for (let y = 0; y < png.height; y += 1) {
    let row = 0;
    for (let x = start; x < end; x += 1)
      if (colorsMatch(pixelAt(png, x, y), color, 10)) row += 1;
    widest = Math.max(widest, row);
  }
  expect(widest, `"${name}" must paint its top boundary`).toBeGreaterThan(
    (end - start) * 0.7,
  );
}

// A color-agnostic boundary in a crop around a control: the middle third of
// each side holds pixels, within `band` pixels of the control's edge, that
// contrast 3:1 with `against`. `inset` is the crop's margin around the
// control. This holds whether the boundary is a border, an outline or a
// shadow, so it also measures system colors in forced-colors mode.
export function expectBoundaryContrast(
  bytes,
  against,
  { inset = 0, band = 3 } = {},
) {
  const png = PNG.sync.read(bytes);
  const left = inset;
  const right = png.width - 1 - inset;
  const top = inset;
  const bottom = png.height - 1 - inset;
  expect(right - left + 1, "The boundary crop is too narrow").toBeGreaterThan(
    16,
  );
  expect(bottom - top + 1, "The boundary crop is too short").toBeGreaterThan(
    16,
  );
  const contrasts = (x, y) =>
    contrast(pixelAt(png, x, y), against) >= nonTextContrastMinimum;
  const middle = (start, end) =>
    Array.from(
      { length: Math.floor((end - start) / 3) },
      (_, index) => Math.ceil(start + (end - start) / 3) + index,
    );
  const offsets = Array.from({ length: band }, (_, index) => index);
  const enough = (positions, sample) =>
    positions.filter((position) =>
      offsets.some((offset) => sample(position, offset)),
    ).length >= Math.ceil(positions.length * 0.9);
  const sides = {
    top: enough(middle(left, right), (x, dy) => contrasts(x, top + dy)),
    bottom: enough(middle(left, right), (x, dy) => contrasts(x, bottom - dy)),
    left: enough(middle(top, bottom), (y, dx) => contrasts(left + dx, y)),
    right: enough(middle(top, bottom), (y, dx) => contrasts(right - dx, y)),
  };
  for (const [side, painted] of Object.entries(sides))
    expect(
      painted,
      `${side} edge of the boundary must contrast at least ${nonTextContrastMinimum}:1 with ${cssColor(against)}`,
    ).toBe(true);
}

// Measures the colors that border a painted focus ring. Ring pixels match the
// outline color after focus and did not before it. Adjacent pixels touch a ring
// pixel and are unchanged by focus, which excludes the ring's own antialiased
// edge; where that edge sits between the ring and its neighbor, the next pixel
// out is used. Colors covering at least 5% of the adjacent samples are
// reported, lowest contrast first, so a stray antialiased glyph pixel cannot
// decide the result.
function focusRingAdjacentColors(beforeBytes, afterBytes, ringColor) {
  const before = PNG.sync.read(beforeBytes);
  const after = PNG.sync.read(afterBytes);
  expect([after.width, after.height]).toEqual([before.width, before.height]);
  const { width, height } = after;
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const isRing = (x, y) =>
    colorsMatch(pixelAt(after, x, y), ringColor) &&
    !colorsMatch(pixelAt(before, x, y), ringColor);
  const unchanged = (x, y) =>
    colorsMatch(pixelAt(before, x, y), pixelAt(after, x, y));
  const counts = new Map();
  let ringPixels = 0;
  let samples = 0;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (!isRing(x, y)) continue;
      ringPixels += 1;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        for (const step of [1, 2]) {
          const nx = x + dx * step;
          const ny = y + dy * step;
          if (!inside(nx, ny) || isRing(nx, ny)) break;
          if (unchanged(nx, ny)) {
            const key = pixelAt(after, nx, ny).join(",");
            counts.set(key, (counts.get(key) ?? 0) + 1);
            samples += 1;
            break;
          }
        }
    }
  expect(
    ringPixels,
    "Keyboard focus must paint visible pixels",
  ).toBeGreaterThan(20);
  expect(
    samples,
    "The focus ring must have measurable neighbors",
  ).toBeGreaterThan(20);
  return [...counts.entries()]
    .filter(([, count]) => count >= samples * 0.05)
    .map(([key, count]) => {
      const color = key.split(",").map(Number);
      return {
        color,
        share: count / samples,
        ratio: contrast(ringColor, color),
      };
    })
    .sort((first, second) => first.ratio - second.ratio);
}

// Every prevalent color next to the focus ring, inside and outside, contrasts
// 3:1 with it. Takes the crop's bytes before and after focus arrived.
export function expectFocusRingContrast(beforeBytes, afterBytes, ringColor) {
  const adjacent = focusRingAdjacentColors(beforeBytes, afterBytes, ringColor);
  expect(adjacent.length).toBeGreaterThan(0);
  for (const { color, ratio } of adjacent)
    expect(
      ratio,
      `The focus ring ${cssColor(ringColor)} must contrast at least ${nonTextContrastMinimum}:1 with adjacent ${cssColor(color)}`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  return adjacent;
}

// The computed outline and the box of the element `locator` resolves to, and
// whether it has keyboard focus.
const outlineState = (locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    return {
      active: element === document.activeElement,
      color: style.outlineColor,
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
      box: { x: box.x, y: box.y, width: box.width, height: box.height },
    };
  });

// Screenshots the control matching `selector` before and after `move` puts
// keyboard focus on it, then expects every prevalent color beside the painted
// ring, inside and outside, to have at least 3:1 contrast with it.
export async function expectFocusRingContrastAfter(page, selector, move) {
  const target = page.locator(selector);
  await target.scrollIntoViewIfNeeded();
  expect(
    await activeMatches(page, selector),
    "The control must start without focus",
  ).toBe(false);
  const box = await target.boundingBox();
  expect(box, "The control must be rendered").not.toBeNull();
  const clip = {
    x: Math.max(0, Math.floor(box.x - 8)),
    y: Math.max(0, Math.floor(box.y - 8)),
    width: Math.ceil(box.width + 16),
    height: Math.ceil(box.height + 16),
  };
  const before = await capture(page, clip);
  await move();
  expect(
    await activeMatches(page, selector),
    "Keyboard focus must reach the control",
  ).toBe(true);
  const state = await outlineState(target);
  expect(state.style, "Focused control must paint a focus ring").not.toBe(
    "none",
  );
  const ring = rgb(state.color);
  expect(ring[3], "Focus ring opacity").toBe(1);
  return expectFocusRingContrast(before, await capture(page, clip), ring);
}

// Channel tolerance for a thin stroke's antialiasing and opacity rounding.
const strokeTolerance = 10;

// The focused control's focus ring appears in screenshot pixels on all four
// sides, where its width and offset place it. Probing the ring's own position
// keeps an icon that changes color on focus from passing as a ring. The
// expected color includes the control's own opacity, which applies to its
// whole layer, focus ring included. The ring must be a CSS outline, as the
// USWDS focus ring is; a ring drawn with box-shadow, a border or a
// pseudo-element fails "must paint a focus ring" and needs a probe of its own.
export async function expectFocusRingPainted(page, locator) {
  const state = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    return {
      active: element === document.activeElement,
      color: style.outlineColor,
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
      opacity: Number(style.opacity),
      box: { x: box.x, y: box.y, width: box.width, height: box.height },
    };
  });
  expect(state.active, "DOM focus must be on the measured control").toBe(true);
  expect(state.style, "Focused control must paint a focus ring").not.toBe(
    "none",
  );
  expect(state.width, "Focus ring width").toBeGreaterThan(0);
  const inset = Math.max(
    6,
    Math.ceil(Math.abs(state.offset) + state.width + 2),
  );
  const clip = {
    x: Math.floor(state.box.x - inset),
    y: Math.floor(state.box.y - inset),
    width: Math.ceil(state.box.width + 2 * inset),
    height: Math.ceil(state.box.height + 2 * inset),
  };
  const png = PNG.sync.read(await capture(page, clip));
  const background = pixelAt(png, 0, 0);
  const ring = rgb(state.color);
  const expected = composite(
    [...ring.slice(0, 3), ring[3] * state.opacity],
    background,
  );
  // A transparent or background-colored focus ring would otherwise match
  // empty pixels.
  expect(
    Math.max(
      ...expected.map((channel, index) =>
        Math.abs(channel - background[index]),
      ),
    ),
    "Focus ring must differ from its surroundings",
  ).toBeGreaterThan(10);
  const left = state.box.x - clip.x;
  const top = state.box.y - clip.y;
  const right = left + state.box.width;
  const bottom = top + state.box.height;
  const distance = state.offset + state.width / 2;
  // A thin stroke on a fractional coordinate can rasterize one pixel away from
  // its geometric midpoint.
  const distances = [distance - 1, distance, distance + 1];
  const paintedAt = (x, y, dx, dy) =>
    distances.some((step) =>
      colorsMatch(
        pixelAt(png, x + dx * step, y + dy * step),
        expected,
        strokeTolerance,
      ),
    );
  const sides = { top: 0, bottom: 0, left: 0, right: 0 };
  for (let x = left + 8; x <= right - 8; x += 2) {
    sides.top += paintedAt(x, top, 0, -1);
    sides.bottom += paintedAt(x, bottom, 0, 1);
  }
  for (let y = top + 8; y <= bottom - 8; y += 2) {
    sides.left += paintedAt(left, y, -1, 0);
    sides.right += paintedAt(right, y, 1, 0);
  }
  for (const [side, painted] of Object.entries(sides))
    expect(
      painted,
      `The ${side} side of the focus ring must be visible in screenshot pixels`,
    ).toBeGreaterThanOrEqual(3);
}

// A computed color as painted over the field's surroundings, so translucent
// system colors in forced-colors mode compare with real pixels.
async function paintedColor(field, value) {
  const { background } = await solidColors(field.locator(".."));
  return composite(rgb(value), background);
}

// The field's computed border, confirmed in a screenshot of the unfocused
// field. Returns the painted color and width. A failure says whether the
// field was hovered or focused when its color was read: forced colors give a
// hovered or focused field a Highlight border, which a later paint may not
// show.
export async function paintedBorder(page, field) {
  await field.evaluate((element) => element.blur());
  const style = await field.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      color: computed.borderTopColor,
      width: Number.parseFloat(computed.borderTopWidth),
      hovered: element.matches(":hover"),
      focused: element.matches(":focus"),
    };
  });
  const color = await paintedColor(field, style.color);
  expectPaintedBorder(
    await capture(page, await borderCrop(field)),
    color,
    style.width,
    `When its color was read the field was ${style.hovered ? "hovered" : "not hovered"} and ${style.focused ? "focused" : "not focused"}`,
  );
  return { color, width: style.width };
}

// Moves focus to the stop before `field`, the element whose id is `previous`,
// then Tab must paint a complete ring around the field, the element whose id
// is `field.id`, in its computed outline color. Both screenshots cover the
// field plus the ring's own extent, so repainted text nearby is not counted.
// Returns the painted ring color.
export async function expectTabPaintsFieldRing(
  page,
  field,
  { previous: previousId },
) {
  const element = page.locator(`#${field.id}`);
  const previous = page.locator(`#${previousId}`);
  await previous.focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, field.id);
  const outline = await element.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      width: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
      style: style.outlineStyle,
      color: style.outlineColor,
    };
  });
  expect(outline.width).toBeGreaterThan(0);
  expect(outline.style).not.toBe("none");
  const clip = await fieldCrop(
    element,
    outline.width + Math.max(outline.offset, 0) + 2,
  );
  const focused = await capture(page, clip);
  await previous.focus();
  const before = await capture(page, clip);
  const ring = await paintedColor(element, outline.color);
  expectPaintedFocus(before, focused, ring);
  return ring;
}

// The unfocused border of the field whose id is `field.id`, then its focus
// ring, each reach 3:1 against the background next to them. `previous` is
// passed to expectTabPaintsFieldRing.
export async function expectBorderAndRingContrast(page, field, { previous }) {
  const element = page.locator(`#${field.id}`);
  const { background } = await solidColors(element.locator(".."));
  const border = await paintedBorder(page, element);
  expect(
    contrast(border.color, background),
    `${field.id} border contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  const ring = await expectTabPaintsFieldRing(page, field, { previous });
  expect(
    contrast(ring, background),
    `${field.id} focus ring contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

// The color the element's computed outline paints. The outline must have a
// width and a style.
export async function outlineColor(locator) {
  const outline = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
      color: style.outlineColor,
    };
  });
  expect(outline.width).toBeGreaterThan(0);
  expect(outline.style).not.toBe("none");
  const color = rgb(outline.color);
  if (color[3] === 1) return color;
  // Chromium can resolve a forced-color outline to a translucent system
  // color. The painted pixels are that color over the surrounding surface.
  const surface = await solidColors(locator.locator(".."));
  return [...composite(color, surface.background), 1];
}

// Screenshots the same ringCrop before and after one press of `key` moves
// focus onto `selector`, which must not hold focus before, and checks that
// the outline is painted. Returns the painted outline color.
export async function expectKeyPaintsFocus(page, selector, key) {
  const target = page.locator(selector);
  expect(await activeMatches(page, selector)).toBe(false);
  const clip = await ringCrop(target);
  const before = await capture(page, clip);
  await page.keyboard.press(key);
  expect(
    await activeMatches(page, selector),
    `${key} must reach ${selector}`,
  ).toBe(true);
  const color = await outlineColor(target);
  expectPaintedFocus(before, await capture(page, clip), color);
  return color;
}

// The ring and paint checks below crop each element's own box plus
// cropMargin from screenshots, rather than use focusCrop, whose 90px default
// cap is narrower than a wide control such as a USWDS megamenu link or search
// field.
const cropMargin = 12;

// The focused element's box, the box of each line it spans, and its computed
// outline, with its label (its text, else its aria-label, else its class)
// and a description for failure messages. Focus inside an open shadow root
// is on the root's element, not on its host.
const focusedOutline = (page) =>
  page.evaluate(() => {
    let element = document.activeElement;
    while (element.shadowRoot?.activeElement)
      element = element.shadowRoot.activeElement;
    const rectBox = ({ x, y, width, height }) => ({ x, y, width, height });
    const style = getComputedStyle(element);
    const label = (
      element.textContent ||
      element.getAttribute("aria-label") ||
      element.className
    )
      .trim()
      .replace(/\s+/g, " ");
    return {
      box: rectBox(element.getBoundingClientRect()),
      lines: [...element.getClientRects()].map(rectBox),
      color: style.outlineColor,
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
      offset: Number.parseFloat(style.outlineOffset),
      label,
      description: `${element.tagName.toLowerCase()} "${label}"`,
    };
  });

// The boxes a focus ring check walks for the focusedOutline `outline`, each
// with the description its failures start with. With `eachLine`, every line
// box of a wrapped inline element is checked as a box of its own, with a ring
// on all four sides. Otherwise the element's whole box is checked.
function ringBoxes(outline, { eachLine = false } = {}) {
  const count = outline.lines.length;
  if (eachLine)
    return outline.lines.map((box, index) => ({
      box,
      description:
        count === 1
          ? outline.description
          : `${outline.description} line ${index + 1} of ${count}`,
    }));
  return [{ box: outline.box, description: outline.description }];
}

const white = [255, 255, 255];
const black = [0, 0, 0];

const grow = (box, by) => ({
  x: box.x - by,
  y: box.y - by,
  width: box.width + by * 2,
  height: box.height + by * 2,
});

const contains = (box, x, y) =>
  x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;

// A mask of the band the outline occupies, plus a pixel of antialiasing each
// way, with white where focus painted the outline color over the unfocused
// pixel. Only the band counts, so neighboring text that renders a shade
// differently between screenshots cannot pass for ring. Forced colors paint a
// translucent outline, which blends with whatever lies under each pixel: the
// surface, or link text under an inset outline. A pixel counts when it shows
// any of `colors` over the unfocused pixel.
function paintedRingMask(beforeBytes, afterBytes, outline, colors) {
  const before = PNG.sync.read(beforeBytes);
  const after = PNG.sync.read(afterBytes);
  const outer = grow(outline.box, outline.offset + outline.width + 1);
  const inner = grow(outline.box, outline.offset - 1);
  const left = Math.max(0, Math.floor(outline.box.x - cropMargin));
  const top = Math.max(0, Math.floor(outline.box.y - cropMargin));
  const right = Math.min(
    after.width,
    Math.ceil(outline.box.x + outline.box.width + cropMargin),
  );
  const bottom = Math.min(
    after.height,
    Math.ceil(outline.box.y + outline.box.height + cropMargin),
  );
  expect(right - left, "The ring must be inside the viewport").toBeGreaterThan(
    0,
  );
  expect(bottom - top).toBeGreaterThan(0);
  const size = { width: right - left, height: bottom - top };
  const unfocused = new PNG(size);
  const focused = new PNG(size);
  for (let y = top; y < bottom; y += 1) {
    for (let x = left; x < right; x += 1) {
      const under = pixelAt(before, x, y);
      const shown = pixelAt(after, x, y);
      const painted =
        contains(outer, x + 0.5, y + 0.5) &&
        !contains(inner, x + 0.5, y + 0.5) &&
        colors.some((color) => colorsMatch(shown, composite(color, under))) &&
        !colorsMatch(shown, under);
      const target = ((y - top) * size.width + (x - left)) * 4;
      unfocused.data.set([...black, 255], target);
      focused.data.set([...(painted ? white : black), 255], target);
    }
  }
  return {
    before: PNG.sync.write(unfocused),
    after: PNG.sync.write(focused),
  };
}

// The integers from `start` to `end`, both rounded outward.
const spanIntegers = (start, end) =>
  Array.from(
    { length: Math.max(0, Math.ceil(end) - Math.floor(start) + 1) },
    (_, index) => Math.floor(start) + index,
  );

// The integers across the middle third of a span, away from the corners
// where one line's ring joins the next.
const middleThird = (start, length) =>
  spanIntegers(start + length / 3, start + (length * 2) / 3);

// The rows or columns along one end of a line box where focus painted no
// outline pixel, given the decoded PNGs `before` and `after`. A pixel counts
// when it is inside the image, shows any of `colors` over the unfocused pixel
// and differs from it, as paintedRingMask does. `band` is the span across the
// end, `along` the positions along it and `horizontal` whether the band runs
// across x.
function unpaintedAlong(before, after, colors, { band, along, horizontal }) {
  const inside = (x, y) =>
    x >= 0 && y >= 0 && x < after.width && y < after.height;
  const painted = (x, y) => {
    if (!inside(x, y)) return false;
    const under = pixelAt(before, x, y);
    const shown = pixelAt(after, x, y);
    return (
      colors.some((color) => colorsMatch(shown, composite(color, under))) &&
      !colorsMatch(shown, under)
    );
  };
  return along.filter(
    (position) =>
      !band.some((across) =>
        horizontal ? painted(across, position) : painted(position, across),
      ),
  );
}

// A wrapped inline element whose outline is merged around its `lines`, the
// focusedOutline `outline`'s line boxes, shows the ring across the middle
// third of each line's left and right ends, the first line's top and the last
// line's bottom. `before` and `after` are the decoded PNGs from before focus
// arrived and after.
function expectRingAtLineEnds(before, after, outline, lines, colors) {
  const { offset, width } = outline;
  // The band an outline edge occupies, plus a pixel of antialiasing each way,
  // `offset` before a left or top edge (beforeEdge) or after a right or
  // bottom edge (afterEdge).
  const beforeEdge = (edge) => [edge - offset - width - 1, edge - offset + 1];
  const afterEdge = (edge) => [edge + offset - 1, edge + offset + width + 1];
  for (const [index, line] of lines.entries()) {
    const rows = middleThird(line.y, line.height);
    const columns = middleThird(line.x, line.width);
    const ends = [
      { end: "left", band: beforeEdge(line.x), along: rows, horizontal: true },
      {
        end: "right",
        band: afterEdge(line.x + line.width),
        along: rows,
        horizontal: true,
      },
    ];
    if (index === 0)
      ends.push({ end: "top", band: beforeEdge(line.y), along: columns });
    if (index === lines.length - 1)
      ends.push({
        end: "bottom",
        band: afterEdge(line.y + line.height),
        along: columns,
      });
    for (const { end, band, along, horizontal = false } of ends)
      expect(
        unpaintedAlong(before, after, colors, {
          band: spanIntegers(...band),
          along,
          horizontal,
        }),
        `Line ${index + 1} of "${outline.label}" must show the focus ring at its ${end} end`,
      ).toEqual([]);
  }
}

// The focused control paints an outline on all four sides. `before` is an
// unfocusedShot taken before focus arrived. `eachLine` checks a wrapped inline
// element line by line, as ringBoxes describes. `lineEnds` checks a wrapped
// inline element whose outline is merged around its lines: each line shows the
// ring across the middle third of both ends, the first line along its top and
// the last along its bottom. Zero-width line boxes are skipped, and a link on
// one line takes the four-side check.
// `alternateColors` are CSS colors the outline may paint instead of its
// computed color, which hides any color a :visited style gives it.
export async function expectFocusPaintedOnFocused(
  page,
  before,
  { eachLine = false, lineEnds = false, alternateColors = [] } = {},
) {
  if (lineEnds && eachLine)
    throw new Error("Pass either lineEnds or eachLine, not both");
  const outline = await focusedOutline(page);
  const colors = [outline.color, ...alternateColors].map(rgb);
  expect(
    outline.width,
    `Outline width on ${outline.description}`,
  ).toBeGreaterThan(0);
  expect(outline.style, `Outline style on ${outline.description}`).not.toBe(
    "none",
  );
  const lines = outline.lines.filter(({ width }) => width > 0);
  if (lineEnds && lines.length > 1) {
    expectRingAtLineEnds(
      PNG.sync.read(before),
      PNG.sync.read(await capture(page)),
      outline,
      lines,
      colors,
    );
    return;
  }
  const boxes = ringBoxes(outline, { eachLine });
  const after = await capture(page);
  for (const { box, description } of boxes) {
    const ring = paintedRingMask(before, after, { ...outline, box }, colors);
    try {
      expectPaintedFocus(ring.before, ring.after, white);
    } catch (error) {
      error.message = `${description}: ${error.message}`;
      throw error;
    }
  }
}

// At each of `sizes`, the viewport sizes to check, Tab through the links
// labelled `labels` as expectTabThroughLinks does, given the `walk` options
// it takes (such as the sentinels' `name`, the links' `selector` and
// `nameFailures`), and expect each link to paint its outline on all four
// sides, comparing an unfocusedShot taken before each press with the
// viewport after it. `paint`, a function of the page, returns the
// expectFocusPaintedOnFocused options for the focused link. Each failure
// starts with its viewport width.
export async function expectFocusPaintedThroughLinks(
  page,
  labels,
  sizes,
  { walk = {}, paint = async () => ({}) } = {},
) {
  await atEachViewport(page, sizes, () =>
    expectTabThroughLinks(page, labels, {
      ...walk,
      visit: async (index, before) =>
        expectFocusPaintedOnFocused(page, before, await paint(page)),
      unfocusedShots: true,
    }),
  );
}

// Walks outward across each side of the focused box, at three points per
// side, finds the outline color and samples the pixels just inside and just
// outside it: the control's own surface and the surface around it. Only the
// sides named in `insideFrom` give inside samples.
function focusRingSurroundings(bytes, box, ring, insideFrom) {
  const png = PNG.sync.read(bytes);
  const sides = {
    left: (t, d) => [box.x - d, box.y + box.height * t],
    right: (t, d) => [box.x + box.width + d, box.y + box.height * t],
    top: (t, d) => [box.x + box.width * t, box.y - d],
    bottom: (t, d) => [box.x + box.width * t, box.y + box.height + d],
  };
  const inside = [];
  const outside = [];
  let painted = 0;
  for (const [side, point] of Object.entries(sides)) {
    for (const t of [0.3, 0.5, 0.7]) {
      const at = (d) => {
        const [x, y] = point(t, d);
        return x >= 0 && y >= 0 && x < png.width - 0.5 && y < png.height - 0.5
          ? pixelAt(png, x, y)
          : undefined;
      };
      const distances = [];
      for (let d = -8; d <= 10; d += 0.5) {
        const color = at(d);
        if (color && colorsMatch(color, ring, 6)) distances.push(d);
      }
      if (!distances.length) continue;
      const within = at(Math.min(...distances) - 2);
      const beyond = at(Math.max(...distances) + 2);
      if (!within || !beyond) continue;
      painted += 1;
      if (insideFrom.includes(side)) inside.push(within);
      outside.push(beyond);
    }
  }
  return {
    painted,
    inside: inside.length ? mostFrequent(inside) : undefined,
    outside: outside.length ? mostFrequent(outside) : undefined,
  };
}

// The focused control's outline contrasts 3:1 with the surface inside it and
// the surface outside it. `eachLine` samples around each line of a wrapped
// inline element, as ringBoxes describes. `sides` narrows the check to one of
// the surfaces, and `insideFrom` reads the inside surface only within those
// sides of the box (`left`, `right`, `top`, `bottom`), for a text link whose
// first and last letters fill its box from side to side.
export async function expectFocusRingContrastOnFocused(
  page,
  {
    eachLine = false,
    sides = ["inside", "outside"],
    insideFrom = ["left", "right", "top", "bottom"],
  } = {},
) {
  const outline = await focusedOutline(page);
  const ring = rgb(outline.color);
  const boxes = ringBoxes(outline, { eachLine });
  const shot = await capture(page);
  for (const { box, description } of boxes) {
    const colors = focusRingSurroundings(shot, box, ring, insideFrom);
    expect(
      colors.painted,
      `The outline on ${description} must be painted on every side`,
    ).toBeGreaterThanOrEqual(6);
    for (const side of sides) {
      expect(
        colors[side],
        `The surface ${side} the outline on ${description} must be sampled`,
      ).toBeDefined();
      expect(
        contrast(ring, colors[side]),
        `Focus ring contrast with the color ${side} ${description}: rgb(${ring.slice(0, 3).join(",")}) against rgb(${colors[side].join(",")})`,
      ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    }
  }
}

// At each of `sizes`, the viewport sizes to check, Tab through the links
// labelled `labels` as expectTabThroughLinks does, given the `walk` options
// it takes (such as the sentinels' `name` and the links' `selector`), and
// expect each link's outline to contrast 3:1 with the surfaces inside and
// outside it. `ring`, a function of the page, returns the
// expectFocusRingContrastOnFocused options for the focused link. Each
// failure starts with its viewport width.
export async function expectFocusRingContrastThroughLinks(
  page,
  labels,
  sizes,
  { walk = {}, ring = async () => ({}) } = {},
) {
  await atEachViewport(page, sizes, () =>
    expectTabThroughLinks(page, labels, {
      ...walk,
      visit: async () =>
        expectFocusRingContrastOnFocused(page, await ring(page)),
    }),
  );
}

// Screenshots `locator` with and without `hideCss` applied, and returns the
// pixels that change: the paint that CSS removes, what shows behind it, and
// where, as [x, y] positions within the crop.
export async function paintRemovedBy(page, locator, hideCss) {
  const box = await locator.boundingBox();
  expect(box, "The painted element must be rendered").not.toBeNull();
  const clip = {
    x: Math.max(0, Math.floor(box.x - cropMargin)),
    y: Math.max(0, Math.floor(box.y - cropMargin)),
    width: Math.ceil(box.width + cropMargin * 2),
    height: Math.ceil(box.height + cropMargin * 2),
  };
  const shown = PNG.sync.read(await capture(page, clip));
  const removeStyle = await addPageStyle(page, hideCss);
  const hidden = PNG.sync.read(await capture(page, clip));
  await removeStyle();
  const painted = [];
  const behind = [];
  const points = [];
  for (let y = 0; y < shown.height; y += 1)
    for (let x = 0; x < shown.width; x += 1) {
      const withPaint = pixelAt(shown, x, y);
      const withoutPaint = pixelAt(hidden, x, y);
      if (!colorsMatch(withPaint, withoutPaint)) {
        painted.push(withPaint);
        behind.push(withoutPaint);
        points.push([x, y]);
      }
    }
  return {
    count: painted.length,
    points,
    painted: painted.length ? mostFrequent(painted) : undefined,
    behind: behind.length ? mostFrequent(behind) : undefined,
    // The strongest contrast any changed pixel reaches, for thin glyphs whose
    // most frequent pixel is an antialiased edge.
    strongest: painted.reduce(
      (best, color, index) => Math.max(best, contrast(color, behind[index])),
      1,
    ),
  };
}

// Screenshots the parent of `locator`, such as the list item around a link,
// with and without `className` on `locator`, and returns the pixels that the
// class paints and what shows behind them, whatever technique paints it: how
// many pixels change, the most frequent of them and of what shows behind,
// and how many contrast at least 3:1 with the pixel behind. The class is put
// back afterwards.
export async function paintAddedByClass(page, locator, className) {
  const box = await locator.locator("xpath=..").boundingBox();
  expect(box, "The current item must be rendered").not.toBeNull();
  const clip = {
    x: Math.max(0, Math.floor(box.x - cropMargin)),
    y: Math.max(0, Math.floor(box.y - cropMargin)),
    width: Math.ceil(box.width + cropMargin * 2),
    height: Math.ceil(box.height + cropMargin * 2),
  };
  const shown = PNG.sync.read(await capture(page, clip));
  const handle = await locator.elementHandle();
  await handle.evaluate(
    (element, name) => element.classList.remove(name),
    className,
  );
  const plain = PNG.sync.read(await capture(page, clip));
  await handle.evaluate(
    (element, name) => element.classList.add(name),
    className,
  );
  const painted = [];
  const behind = [];
  let contrasting = 0;
  for (let y = 0; y < shown.height; y += 1)
    for (let x = 0; x < shown.width; x += 1) {
      const withState = pixelAt(shown, x, y);
      const withoutState = pixelAt(plain, x, y);
      if (!colorsMatch(withState, withoutState)) {
        painted.push(withState);
        behind.push(withoutState);
        if (contrast(withState, withoutState) >= nonTextContrastMinimum)
          contrasting += 1;
      }
    }
  return {
    count: painted.length,
    painted: painted.length ? mostFrequent(painted) : undefined,
    behind: behind.length ? mostFrequent(behind) : undefined,
    contrasting,
  };
}

// The paint that `hideCss` removes covers at least `minimumPixels` and
// contrasts `minimum`:1 with what shows behind it. Solid shapes are judged by
// their most frequent color; `glyph` judges thin strokes, such as a 16px
// icon or button text, by their strongest pixel, since antialiased edges
// outnumber the solid core.
export async function expectPaintContrast(
  page,
  locator,
  hideCss,
  description,
  { minimum = nonTextContrastMinimum, minimumPixels = 20, glyph = false } = {},
) {
  const paint = await paintRemovedBy(page, locator, hideCss);
  expect(paint.count, `${description} must be painted`).toBeGreaterThanOrEqual(
    minimumPixels,
  );
  expect(
    glyph ? paint.strongest : contrast(paint.painted, paint.behind),
    `${description} contrast: rgb(${paint.painted.join(",")}) against rgb(${paint.behind.join(",")})`,
  ).toBeGreaterThanOrEqual(minimum);
}

// An icon-only button whose icon is a CSS background image or mask: the button
// meets the minimum target size, the icon's paint color composited at the
// button's opacity has 3:1 contrast with the background, and the ink in the
// central `glyphSize` square forms `shape`, "chevron-down" or "x". A background
// SVG paints its path or root fill, black when it sets none; a mask paints the
// button's background color, as forced colors does. The background is sampled
// 2px inside the top-left corner. `label` names the icon when its SVG cannot
// be loaded.
export async function expectIconButtonPaint(
  page,
  button,
  { shape, glyphSize = 22, label = "icon" },
) {
  if (shape !== "chevron-down" && shape !== "x")
    throw new Error(`Unknown icon shape: ${shape}`);
  const style = await button.evaluate(async (element, name) => {
    const css = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    let foreground = css.backgroundColor;
    if (!css.maskImage.includes("url(")) {
      const url =
        css.backgroundImage.match(/url\("([^"]+)"\)/)?.[1] ||
        css.backgroundImage.match(/url\(([^)]+)\)/)?.[1];
      if (url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Cannot load ${name}: ${url}`);
        const svg = new window.DOMParser().parseFromString(
          await response.text(),
          "image/svg+xml",
        ).documentElement;
        const path = svg.querySelector("path");
        const fill =
          path?.getAttribute("fill") ||
          path?.style?.fill ||
          svg.getAttribute("fill") ||
          svg.style?.fill ||
          "rgb(0, 0, 0)";
        const probe = document.createElement("span");
        probe.style.color = fill;
        document.body.append(probe);
        foreground = getComputedStyle(probe).color;
        probe.remove();
      }
    }
    return {
      backgroundImage: css.backgroundImage,
      maskImage: css.maskImage,
      foreground,
      opacity: Number(css.opacity),
      box: { x: box.x, y: box.y, width: box.width, height: box.height },
    };
  }, label);
  expect(style.box.width, "Icon button width").toBeGreaterThanOrEqual(
    minimumTargetSize,
  );
  expect(style.box.height, "Icon button height").toBeGreaterThanOrEqual(
    minimumTargetSize,
  );
  expect(
    style.backgroundImage.includes("url(") || style.maskImage.includes("url("),
    "Icon must be a real SVG image or mask",
  ).toBe(true);
  expect(style.opacity, "Icon opacity").toBeGreaterThan(0);
  const png = PNG.sync.read(
    await capture(page, {
      x: Math.floor(style.box.x),
      y: Math.floor(style.box.y),
      width: Math.ceil(style.box.width),
      height: Math.ceil(style.box.height),
    }),
  );
  const background = pixelAt(png, 2, 2);
  const color = rgb(style.foreground);
  const foreground = composite(
    [...color.slice(0, 3), color[3] * style.opacity],
    background,
  );
  expect(
    contrast(foreground, background),
    `Composite icon color must have at least ${nonTextContrastMinimum}:1 contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  // Antialiased edge pixels count toward the silhouette at a lower threshold;
  // the 3:1 check above uses the underlying paint color.
  const ink = [];
  const cx = png.width / 2;
  const cy = png.height / 2;
  const half = glyphSize / 2;
  for (let y = Math.floor(cy - half); y < Math.ceil(cy + half); y += 1)
    for (let x = Math.floor(cx - half); x < Math.ceil(cx + half); x += 1)
      if (contrast(pixelAt(png, x, y), background) >= 1.5) ink.push({ x, y });
  const ys = ink.map(({ y }) => y);
  const xs = ink.map(({ x }) => x);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const height = maxY - minY + 1;
  expect(
    Math.max(...xs) - Math.min(...xs) + 1 >= 5 && height >= 3,
    "Icon pixels must form a visible symbol",
  ).toBe(true);
  const top = ink.filter(({ y }) => y <= minY + (height - 1) * 0.25);
  const bottom = ink.filter(({ y }) => y >= maxY - (height - 1) * 0.25);
  const middle = ink.filter(({ y }) => Math.abs(y - (minY + maxY) / 2) <= 1);
  const span = (points) =>
    points.length
      ? Math.max(...points.map(({ x }) => x)) -
        Math.min(...points.map(({ x }) => x))
      : Number.NaN;
  if (shape === "chevron-down")
    expect(
      span(top) - span(bottom) >= 2,
      "Icon pixels must form a downward chevron",
    ).toBe(true);
  else
    expect(
      span(top) - span(middle) >= 2 && span(bottom) - span(middle) >= 2,
      "Icon pixels must form a clear X",
    ).toBe(true);
}

// The default smallest width and height, in pixels, of a visible icon. A
// single chevron, about the narrowest icon a button draws, paints 7px by 12px.
const minimumIconExtent = 6;

// The icon-only `button` draws its icon from a CSS image or mask, and the
// icon's pixels form a visible symbol, at least `minimumExtent` pixels in each
// direction, with at least 3:1 contrast against the button's own surface, the
// most frequent color inside it. Reading pixels rather than the SVG's fill
// also measures the system colors forced colors paint through the mask.
export async function expectCssIconPainted(
  page,
  button,
  { minimumExtent = minimumIconExtent } = {},
) {
  await button.scrollIntoViewIfNeeded();
  const style = await button.evaluate((element) => {
    const css = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    return {
      image: `${css.backgroundImage} ${css.maskImage}`,
      box: { x: box.x, y: box.y, width: box.width, height: box.height },
    };
  });
  expect(
    style.image.includes("url("),
    "Icon must be a real SVG image or mask",
  ).toBe(true);
  const png = PNG.sync.read(
    await capture(page, {
      x: Math.ceil(style.box.x),
      y: Math.ceil(style.box.y),
      width: Math.floor(style.box.width) - 1,
      height: Math.floor(style.box.height) - 1,
    }),
  );
  const colors = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) colors.push(pixelAt(png, x, y));
  const surface = mostFrequent(colors);
  const ink = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1)
      if (contrast(pixelAt(png, x, y), surface) >= nonTextContrastMinimum)
        ink.push({ x, y });
  const extent = (axis) =>
    ink.length
      ? Math.max(...ink.map((point) => point[axis])) -
        Math.min(...ink.map((point) => point[axis])) +
        1
      : 0;
  expect(
    extent("x") >= minimumExtent && extent("y") >= minimumExtent,
    `Icon pixels with at least ${nonTextContrastMinimum}:1 contrast must form a visible symbol`,
  ).toBe(true);
}

// Relative luminance discards hue, so the contrast ratio between an enabled
// color and its disabled counterpart measures their difference in lightness
// alone. `enabled` and `disabled` map the same surface names (text, fill,
// border) to colors; one surface that differs enough is sufficient.
export function expectDisabledLightnessDifference(
  enabled,
  disabled,
  { description = "Disabled and enabled colors" } = {},
) {
  const ratios = Object.entries(enabled).map(([surface, color]) => {
    expect(disabled[surface], `Disabled ${surface} color`).toBeDefined();
    return [surface, contrast(color, disabled[surface])];
  });
  expect(ratios.length, "Surfaces to compare").toBeGreaterThan(0);
  expect(
    Math.max(...ratios.map(([, ratio]) => ratio)),
    `${description} must differ in lightness by at least ${lightnessDifferenceMinimum}:1: ${ratios
      .map(
        ([surface, ratio]) =>
          `${surface} ${cssColor(enabled[surface])} against ${cssColor(disabled[surface])}, ${ratio.toFixed(2)}:1`,
      )
      .join("; ")}`,
  ).toBeGreaterThanOrEqual(lightnessDifferenceMinimum);
}

// Crop margin around a choice for the boundary check. Adjacent choices, such
// as the dates of a calendar grid, can touch, so the check reads only the band
// just inside the choice's own edges.
const boundaryMargin = 1;

// Screenshots the choice `locator`, one option among several such as a
// calendar date, with a one pixel margin and expects a boundary with at least
// 3:1 contrast against `against`, by default the choice's own fill, along all
// four sides, just inside its edges, so the choice shows without color.
export async function expectChoiceOutlined(page, locator, { against } = {}) {
  const box = await locator.boundingBox();
  expect(box, `${locator} must be rendered`).not.toBeNull();
  const bytes = await capture(page, {
    x: Math.floor(box.x) - boundaryMargin,
    y: Math.floor(box.y) - boundaryMargin,
    width: Math.ceil(box.width) + 2 * boundaryMargin,
    height: Math.ceil(box.height) + 2 * boundaryMargin,
  });
  const png = PNG.sync.read(bytes);
  const fill =
    against ??
    mostFrequent(
      Array.from({ length: png.width }, (_, x) =>
        pixelAt(png, x, png.height / 2),
      ),
    );
  expectBoundaryContrast(bytes, fill, { inset: boundaryMargin });
}

// The choice `locator` stands out from ordinary choices, filled
// `ordinaryFill`, by more than hue: its fill differs from `ordinaryFill` in
// lightness by at least 3:1, or a boundary with at least 3:1 contrast against
// `ordinaryFill` runs along all four sides just inside its edges. Either
// technique meets the outcome, so the check prescribes neither. A focused
// choice cannot take the outline route, since its focus ring would pass it.
// `description` names the pair in a failure, which reports both techniques.
export async function expectChoiceStandsOut(
  page,
  locator,
  ordinaryFill,
  description,
) {
  const lightness = contrast(
    (await solidColors(locator)).background,
    ordinaryFill,
  );
  if (lightness >= lightnessDifferenceMinimum) return;
  expect(
    await isFocused(locator),
    `${description} lightness difference ${lightness.toFixed(2)}:1 is below ${lightnessDifferenceMinimum}:1, and an outline on a focused choice may be its focus ring`,
  ).toBe(false);
  try {
    await expectChoiceOutlined(page, locator, { against: ordinaryFill });
  } catch (error) {
    throw new Error(
      `${description} lightness difference ${lightness.toFixed(2)}:1 is below ${lightnessDifferenceMinimum}:1 and no outline stands in: ${error.message}`,
      { cause: error },
    );
  }
}

// An underline is one row of ink covering most of the label's width. Glyph
// rows never cover that much. The row is read with skip-ink off: skip-ink
// breaks the line around descenders, and Linux Chromium leaves 59 of the
// 77px under "Languages" inked. Turning it off only joins a line the element
// already paints, so a missing, clipped or invisible underline still fails.
export async function expectUnderlinePainted(page, element, name) {
  const skipInk = await element.evaluate((node) => {
    const previous = node.style.textDecorationSkipInk;
    node.style.textDecorationSkipInk = "none";
    return previous;
  });
  try {
    await expectUnbrokenUnderline(page, element, name);
  } finally {
    await element.evaluate((node, previous) => {
      node.style.textDecorationSkipInk = previous;
    }, skipInk);
  }
}

// In each row from the top of the element or its first child to two pixels
// below the lower of their bottoms, counts the pixels across the first child
// that contrast 2:1 with the element's background. The widest row must cover
// 80% of the child's width.
async function expectUnbrokenUnderline(page, element, name) {
  const image = await elementImage(page, element);
  const { background: surface } = await solidColors(element);
  const text = await element.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node.firstChild);
    const rect = range.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return {
      left: Math.ceil(rect.left),
      right: Math.floor(rect.right),
      top: Math.ceil(Math.min(rect.top, box.top)),
      bottom: Math.floor(Math.max(rect.bottom, box.bottom)) + 2,
    };
  });
  const lastRow = Math.min(text.bottom, image.clip.y + image.png.height - 1);
  let widest = 0;
  for (let y = Math.max(text.top, image.clip.y); y <= lastRow; y += 1) {
    let inked = 0;
    for (let x = text.left; x < text.right; x += 1)
      if (contrast(pagePixel(image, { x, y }), surface) >= 2) inked += 1;
    widest = Math.max(widest, inked);
  }
  expect(
    widest,
    `${name} must paint an underline across its label`,
  ).toBeGreaterThanOrEqual(Math.floor((text.right - text.left) * 0.8));
}

// The edge and focus ring samplers below compare screenshot pixels before and
// after focus within this channel tolerance, for antialiasing and color
// rounding.
const channelTolerance = 3;

// rgb() for a screenshot pixel, unrounded: cssColor rounds, which would change
// these samplers' messages when a solidColors backdrop is fractional.
const pixelCss = ([red, green, blue]) => `rgb(${red}, ${green}, ${blue})`;

// Page points along the middle third of each edge of `element`, `distance`
// pixels outside its box (negative is inside), away from rounded corners. A
// point is on the page surface unless it lands on another control or inside
// the visible outline of another `neighbors` match, such as a static focus
// ring, so a neighbor is never mistaken for the background the element sits
// on. With `coverage: "boxes"`, a point inside another `neighbors` match's box
// counts as on that neighbor instead of being hit tested, for neighbors spaced
// exactly a ring's reach apart, where hit testing rounds a ring line beside
// one into the next.
function edgeLines(
  element,
  distances,
  { neighbors = null, coverage = "hit-test" } = {},
) {
  const options = {
    offsets: distances,
    byBoxes: coverage === "boxes",
    neighborSelector: neighbors,
    controls: ["button, a, input, select, textarea", neighbors]
      .filter(Boolean)
      .join(", "),
  };
  return element.evaluate(
    (node, { offsets, byBoxes, neighborSelector, controls }) => {
      const rect = node.getBoundingClientRect();
      const range = (start, end) => {
        const first = Math.ceil(start);
        return Array.from(
          { length: Math.max(0, Math.floor(end) - first + 1) },
          (_, index) => first + index,
        );
      };
      const across = range(
        rect.left + rect.width / 3,
        rect.right - rect.width / 3,
      );
      const down = range(
        rect.top + rect.height / 3,
        rect.bottom - rect.height / 3,
      );
      const edges = {
        top: (distance) =>
          across.map((x) => ({ x, y: Math.floor(rect.top) - 1 - distance })),
        bottom: (distance) =>
          across.map((x) => ({ x, y: Math.ceil(rect.bottom) + distance })),
        left: (distance) =>
          down.map((y) => ({ x: Math.floor(rect.left) - 1 - distance, y })),
        right: (distance) =>
          down.map((y) => ({ x: Math.ceil(rect.right) + distance, y })),
      };
      const others = neighborSelector
        ? [...document.querySelectorAll(neighborSelector)].filter(
            (other) => other !== node,
          )
        : [];
      const boxes = byBoxes
        ? others.map((other) => other.getBoundingClientRect())
        : [];
      const outlines = others.flatMap((other) => {
        const style = getComputedStyle(other);
        const width = Number.parseFloat(style.outlineWidth);
        if (style.outlineStyle === "none" || !(width > 0)) return [];
        const reach =
          Math.max(0, Number.parseFloat(style.outlineOffset)) + width;
        const box = other.getBoundingClientRect();
        return [
          {
            left: box.left - reach,
            right: box.right + reach,
            top: box.top - reach,
            bottom: box.bottom + reach,
          },
        ];
      });
      const encloses =
        ({ x, y }) =>
        (box) =>
          x + 1 > box.left &&
          x < box.right &&
          y + 1 > box.top &&
          y < box.bottom;
      const onOtherControl = (point) => {
        if (byBoxes) return boxes.some(encloses(point));
        const hit = document.elementFromPoint(point.x + 0.5, point.y + 0.5);
        // The element's own box counts: unstyled glyph boxes overhang it.
        const control = hit?.closest(controls);
        return !hit || (Boolean(control) && control !== node);
      };
      const isSurface = (point) =>
        !onOtherControl(point) && !outlines.some(encloses(point));
      return Object.entries(edges).map(([edge, at]) => ({
        edge,
        lines: Object.fromEntries(
          Object.entries(offsets).map(([name, distance]) => [
            name,
            at(distance).map((point) => ({
              ...point,
              surface: distance < 0 || isSurface(point),
            })),
          ]),
        ),
      }));
    },
    options,
  );
}

// Edges whose `names` lines lie entirely on the page surface.
function surfaceEdges(edges, names) {
  return edges.filter(({ lines }) =>
    names.every((name) => lines[name].every(({ surface }) => surface)),
  );
}

// The element's painted edge two pixels inside its box against the surface
// two pixels outside it: an outline stroke, or a forced-colors border. Edges
// that touch another control or a `neighbors` match are not sampled. The
// surface points are hit tested in the viewport, so an element below the fold
// is scrolled into view first, as elementImage scrolls it for the screenshot.
export async function expectEdgeContrast(
  page,
  element,
  name,
  { neighbors } = {},
) {
  await element.scrollIntoViewIfNeeded();
  const edges = surfaceEdges(
    await edgeLines(element, { edge: -2, surface: 2 }, { neighbors }),
    ["surface"],
  );
  expect(
    edges.length,
    `${name}: at least two edges must border the page surface`,
  ).toBeGreaterThanOrEqual(2);
  const image = await elementImage(page, element);
  for (const { edge, lines } of edges) {
    for (const [index, point] of lines.edge.entries()) {
      const stroke = pagePixel(image, point);
      const surface = pagePixel(image, lines.surface[index]);
      expect(
        contrast(stroke, surface),
        `${name} ${edge} boundary ${pixelCss(stroke)} against ${pixelCss(surface)}`,
      ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    }
  }
}

// The most common color two pixels inside the element's left edge: the fill
// of a filled control or the stroke of an outlined one.
export async function insideEdgeColor(page, element) {
  const [, , left] = await edgeLines(element, { body: -2 });
  const image = await elementImage(page, element);
  return mostFrequent(left.lines.body.map((point) => pagePixel(image, point)));
}

async function outlineOf(element) {
  return element.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      color: style.outlineColor,
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
    };
  });
}

async function expectOutlineOnFocus(element, name) {
  expect(await isFocused(element), `Keyboard focus must reach ${name}`).toBe(
    true,
  );
  const outline = await outlineOf(element);
  expect(outline.width, `${name} focus ring width`).toBeGreaterThan(0);
  expect(outline.style, `${name} focus ring style`).not.toBe("none");
  return outline;
}

const ringLines = (element, outline, neighbors) =>
  edgeLines(
    element,
    { ring: Math.max(0, outline.offset) + Math.floor(outline.width / 2) },
    { neighbors },
  );

async function expectRingPainted(page, element, before, name, outline, edges) {
  const color = rgb(outline.color);
  const after = await elementImage(page, element);
  expect(after.clip, `${name} must not move when focused`).toEqual(before.clip);
  for (const { edge, lines } of edges) {
    // A pixel already in the ring color, such as under a neighbor's static
    // ring, counts as painted when it keeps that color.
    const unpainted = lines.ring.filter((point) => {
      const was = pagePixel(before, point);
      const now = pagePixel(after, point);
      return (
        (colorsMatch(was, now, channelTolerance) &&
          !colorsMatch(was, color, channelTolerance)) ||
        !colorsMatch(now, composite(color, was), channelTolerance)
      );
    });
    expect(
      unpainted.length,
      `${name} ${edge} edge of the focus ring must be painted`,
    ).toBe(0);
  }
}

// `before` is the elementImage taken before keyboard focus reached the
// element. Along the middle of the ring on every edge that borders the page
// surface, focus must change each pixel to the ring color composited over what
// was there.
export async function expectFocusRingPaintedOver(
  page,
  element,
  before,
  name,
  { neighbors } = {},
) {
  const outline = await expectOutlineOnFocus(element, name);
  const edges = surfaceEdges(await ringLines(element, outline, neighbors), [
    "ring",
  ]);
  expect(
    edges.length,
    `${name}: at least two edges of the focus ring must border the page surface`,
  ).toBeGreaterThanOrEqual(2);
  await expectRingPainted(page, element, before, name, outline, edges);
}

// Like expectFocusRingPaintedOver, but on all four edges, including where the
// ring passes over a neighbor: no neighbor may paint over any of it.
async function expectCompleteFocusRingPaintedOver(
  page,
  element,
  before,
  name,
  { neighbors } = {},
) {
  const outline = await expectOutlineOnFocus(element, name);
  const edges = await ringLines(element, outline, neighbors);
  await expectRingPainted(page, element, before, name, outline, edges);
}

// The focused ring, sampled along its middle, against the gap between it and
// the element and against the surface beyond it. With no gap, the ring meets
// the background behind the element. Edges whose ring or gap touches another
// control or a `neighbors` match are not sampled; beyond is sampled only
// where it is page surface. `coverage` decides what touches a neighbor, as in
// edgeLines.
export async function expectFocusRingSurroundContrast(
  page,
  element,
  name,
  { neighbors, coverage } = {},
) {
  const { width, offset } = await expectOutlineOnFocus(element, name);
  const hasGap = offset >= 2;
  const distances = {
    ring: Math.max(0, offset) + Math.floor(width / 2),
    beyond: Math.max(0, offset) + width + 1,
    ...(hasGap ? { gap: offset - 2 } : {}),
  };
  const edges = surfaceEdges(
    await edgeLines(element, distances, { neighbors, coverage }),
    hasGap ? ["ring", "gap"] : ["ring"],
  );
  expect(
    edges.length,
    `${name}: at least two ring edges must border the page surface`,
  ).toBeGreaterThanOrEqual(2);
  const backdrop = hasGap ? null : (await solidColors(element)).background;
  const image = await elementImage(page, element);
  for (const { edge, lines } of edges) {
    for (const [index, point] of lines.ring.entries()) {
      const ring = pagePixel(image, point);
      const around = {
        gap: hasGap ? pagePixel(image, lines.gap[index]) : backdrop,
        ...(lines.beyond[index].surface
          ? { beyond: pagePixel(image, lines.beyond[index]) }
          : {}),
      };
      for (const [neighbor, color] of Object.entries(around))
        expect(
          contrast(ring, color),
          `${name} ${edge} focus ring ${pixelCss(ring)} against ${neighbor} ${pixelCss(color)}`,
        ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    }
  }
}

// Tab from the sentinel at `from` onto each `selector` match in turn. Each
// match's elementImage from before the first Tab is compared with its image
// once focus reaches it. A match of the `staticRing` selector paints its ring
// without focus, so its image does not change; it only has to take focus.
// `complete` checks the whole ring, including where it crosses a neighbor,
// `nameOf` names an element in messages, and `noun` names the matches in the
// count message ("Focusable links").
export async function expectFocusRingOnEach(
  page,
  {
    selector,
    from,
    staticRing = null,
    neighbors,
    nameOf = trimmedText,
    complete = false,
    noun,
  },
) {
  const expectRing = complete
    ? expectCompleteFocusRingPaintedOver
    : expectFocusRingPaintedOver;
  await page.locator(from).focus();
  const elements = await page.locator(selector).all();
  expect(elements.length, `Focusable ${noun}`).toBeGreaterThan(0);
  const before = [];
  for (const element of elements)
    before.push(await elementImage(page, element));
  for (const [index, element] of elements.entries()) {
    await page.keyboard.press("Tab");
    if (
      staticRing &&
      (await element.evaluate((node, ring) => node.matches(ring), staticRing))
    ) {
      expect(await focusedText(page), `Focus after Tab ${index + 1}`).toBe(
        await trimmedText(element),
      );
      continue;
    }
    await expectRing(page, element, before[index], await nameOf(element), {
      neighbors,
    });
  }
}

// Tab from the sentinel at `from` onto each `selector` match and sample its
// focus ring with expectFocusRingSurroundContrast: at least 3:1 against the
// gap inside it and the surface beyond it. `nameOf` names an element in
// messages, `neighbors` and `coverage` decide which ring edges touch a
// neighbor, and `noun` names the matches in the count message.
export async function expectFocusRingContrastOnEach(
  page,
  { selector, from, neighbors, nameOf = trimmedText, coverage, noun },
) {
  const elements = await page.locator(selector).all();
  expect(elements.length, `Focusable ${noun}`).toBeGreaterThan(0);
  await page.locator(from).focus();
  for (const element of elements) {
    await page.keyboard.press("Tab");
    const name = await nameOf(element);
    await expectFocusRingSurroundContrast(page, element, name, {
      neighbors,
      coverage,
    });
  }
}

// Read every `selector` match's text idle, then hover, press and
// keyboard-focus each match in turn. The text is at least 4.5:1 against its
// background in every state. `place` says where an element sits, after the
// state in messages ("idle in group 1"), `tab` moves keyboard focus onto an
// element, and `noun` names the matches in the count message ("Enabled
// links").
export async function expectTextContrastInStates(
  page,
  { selector, tab, place = async () => "", noun },
) {
  const elements = await page.locator(selector).all();
  expect(elements.length, `Enabled ${noun}`).toBeGreaterThan(0);
  const places = [];
  for (const element of elements) places.push(await place(element));
  const state = (moment, index) => ({
    state: [moment, places[index]].filter(Boolean).join(" "),
  });
  for (const [index, element] of elements.entries())
    await expectTextContrast(element, state("idle", index));
  for (const [index, element] of elements.entries()) {
    await element.hover();
    await expectTextContrast(element, state("hovered", index));
    await page.mouse.down();
    await expectTextContrast(element, state("pressed", index));
    // Release off the element so the press is cancelled, not activated.
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await tab(page, element);
    await expectTextContrast(element, state("focused", index));
  }
}

// Sample the painted edge of every `selector` match idle, hovered, pressed and
// keyboard-focused with expectEdgeContrast. Edges shared with another control
// or a `neighbors` match are not sampled; the rest are at least 3:1 against
// the surface around the element. `nameOf` names an element in messages,
// `tab` moves keyboard focus onto it, and `noun` names the matches in the
// count message.
export async function expectEdgeContrastInStates(
  page,
  { selector, tab, neighbors, nameOf = trimmedText, noun },
) {
  const elements = await page.locator(selector).all();
  expect(elements.length, `Enabled ${noun}`).toBeGreaterThan(0);
  for (const element of elements) {
    const name = await nameOf(element);
    await expectEdgeContrast(page, element, `${name} idle`, { neighbors });
    await element.hover();
    await expectEdgeContrast(page, element, `${name} hovered`, { neighbors });
    await page.mouse.down();
    await expectEdgeContrast(page, element, `${name} pressed`, { neighbors });
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await tab(page, element);
    await expectEdgeContrast(page, element, `${name} focused`, { neighbors });
  }
}
