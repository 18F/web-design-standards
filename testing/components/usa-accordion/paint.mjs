import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  composite,
  contrast,
  expectBoundaryContrast,
  expectTextContrast,
  nonTextContrastMinimum,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  capture,
  colorsMatch,
  expectPaintedFocus,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";
import {
  buttonAt,
  buttons,
  expectFocusedControl,
  panelIds,
} from "#components/usa-accordion/assertions.mjs";

const buttonCropMargin = 6;

/** The least contrast with the button fill that counts a pixel as icon ink. */
const iconInkContrast = 1.5;

/**
 * A crop around a whole button with room for a ring drawn outside it. The
 * shared focusCrop caps its size for small controls; accordion buttons span
 * the container.
 */
async function buttonCrop(button, margin = buttonCropMargin) {
  const bounds = await button.boundingBox();
  expect(bounds, "Button bounds").not.toBeNull();
  return {
    x: Math.floor(bounds.x - margin),
    y: Math.floor(bounds.y - margin),
    width: Math.ceil(bounds.width + margin * 2),
    height: Math.ceil(bounds.height + margin * 2),
  };
}

export const buttonImage = async (page, button) =>
  capture(page, await buttonCrop(button));

/**
 * Screenshots of every button with focus parked on the sentinel before the
 * accordion, so each later comparison isolates the ring focus adds.
 */
export async function unfocusedImages(page) {
  await page.locator("#before-accordion").focus();
  const images = [];
  for (const button of await buttons(page).all())
    images.push(await buttonImage(page, button));
  return images;
}

/**
 * Text colors for a button. The button paints its own background color and
 * draws the icon as a background image beside the text (the reflow and text
 * spacing tests show the icon never sits under text), so the shared
 * solidColors check, which rejects any background image, runs on the heading
 * behind the button instead.
 */
async function buttonTextColors(button) {
  const behind = await solidColors(button.locator("xpath=.."));
  const own = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      background: style.backgroundColor,
      opacity: style.opacity,
      filter: style.filter,
      blend: style.mixBlendMode,
      textShadow: style.textShadow,
      visibility: style.visibility,
    };
  });
  expect(own, "Button text paint").toMatchObject({
    opacity: "1",
    filter: "none",
    blend: "normal",
    textShadow: "none",
    visibility: "visible",
  });
  const background = composite(rgb(own.background), behind.background);
  return {
    foreground: composite(rgb(own.color), background),
    background,
  };
}

/** The button's title has at least 4.5:1 contrast with its fill in `state`. */
export const expectButtonTextContrast = async (button, state) =>
  expectTextContrast(button, {
    state,
    colors: await buttonTextColors(button),
  });

/**
 * The icon, found in a screenshot of the button: every pixel that contrasts at
 * least 1.5:1 with the button's background color. Text must be hidden first
 * (see withHiddenButtonText), or checked separately, so glyphs are not
 * counted.
 */
function iconInk(png, background) {
  const ink = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) {
      const color = pixelAt(png, x, y);
      if (contrast(color, background) >= iconInkContrast)
        ink.push({ x, y, color });
    }
  return ink;
}

const boundsOf = (points) => {
  const left = Math.min(...points.map(({ x }) => x));
  const right = Math.max(...points.map(({ x }) => x));
  const top = Math.min(...points.map(({ y }) => y));
  const bottom = Math.max(...points.map(({ y }) => y));
  return {
    left,
    right,
    top,
    bottom,
    width: right - left + 1,
    height: bottom - top + 1,
  };
};

/**
 * The icon occupies the padding on one side of the button; the text sits in
 * the content box. Returns that padding strip in page coordinates.
 */
async function iconStrip(button) {
  const box = await button.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const start = Number.parseFloat(style.paddingInlineStart);
    const end = Number.parseFloat(style.paddingInlineEnd);
    const border = Number.parseFloat(style.borderTopWidth);
    const iconAtStart = start >= end;
    return {
      x:
        (iconAtStart ? rect.left : rect.right - end) +
        (iconAtStart ? border : 0),
      y: rect.top + border,
      width: (iconAtStart ? start : end) - border,
      height: rect.height - border * 2,
    };
  });
  return {
    x: Math.ceil(box.x),
    y: Math.ceil(box.y),
    width: Math.floor(box.width),
    height: Math.floor(box.height),
  };
}

/**
 * The painted icon of a button: its ink bounds, its most frequent solid color
 * and the background it sits on, measured from pixels in the padding strip.
 * The background is the strip's most frequent color, so the measurement also
 * holds in forced colors, where computed colors can differ from paint.
 */
export async function paintedIcon(page, button) {
  await button.scrollIntoViewIfNeeded();
  const png = PNG.sync.read(await capture(page, await iconStrip(button)));
  const strip = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) strip.push(pixelAt(png, x, y));
  const background = mostFrequent(strip);
  const ink = iconInk(png, background);
  expect(ink.length, "The icon must paint visible pixels").toBeGreaterThan(20);
  const strongest = ink.reduce((best, pixel) =>
    contrast(pixel.color, background) > contrast(best.color, background)
      ? pixel
      : best,
  );
  // The icon's solid core: pixels matching its most contrasting color.
  const core = ink.filter((pixel) => colorsMatch(pixel.color, strongest.color));
  expect(core.length, "The icon must have a solid core").toBeGreaterThan(10);
  return {
    ...boundsOf(ink),
    color: strongest.color,
    background,
    ratio: contrast(strongest.color, background),
  };
}

/**
 * A plus sign is about as tall as it is wide; a minus sign is a flat bar.
 * Shape, not color, tells the two states apart.
 */
export function iconShape(icon) {
  const aspect = icon.height / icon.width;
  if (aspect >= 0.7) return "plus";
  if (aspect <= 0.35) return "minus";
  return `unrecognized ${icon.width}x${icon.height}`;
}

/** The open button shows a minus, the closed button a plus. */
export async function expectStateShapes(page, open, closed) {
  expect(
    await open.getAttribute("aria-expanded"),
    "Open button expanded state",
  ).toBe("true");
  expect(
    await closed.getAttribute("aria-expanded"),
    "Closed button expanded state",
  ).toBe("false");
  expect(iconShape(await paintedIcon(page, open)), "Open icon").toBe("minus");
  expect(iconShape(await paintedIcon(page, closed)), "Closed icon").toBe(
    "plus",
  );
}

/**
 * Test-only measurement style: hides button text without changing layout so
 * the icon's ink can be located, then removes itself.
 */
async function withHiddenButtonText(page, measure) {
  const style = await page.addStyleTag({
    content: ".usa-accordion__button { color: transparent !important; }",
  });
  try {
    return await measure();
  } finally {
    await style.evaluate((element) => element.remove());
  }
}

/**
 * The ink bounds of a button's icon in page coordinates, measured over the
 * whole button with its text hidden. `screenshot` takes the page and a
 * viewport clip and returns a PNG with one image pixel per px.
 */
export async function iconBounds(page, button, screenshot = capture) {
  await button.scrollIntoViewIfNeeded();
  return withHiddenButtonText(page, async () => {
    const clip = await buttonCrop(button, 0);
    const png = PNG.sync.read(await screenshot(page, clip));
    const background = rgb(
      await button.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    );
    const ink = iconInk(png, background);
    expect(ink.length, "The icon must paint visible pixels").toBeGreaterThan(
      20,
    );
    const bounds = boundsOf(ink);
    return {
      left: clip.x + bounds.left,
      right: clip.x + bounds.right + 1,
      top: clip.y + bounds.top,
      bottom: clip.y + bounds.bottom + 1,
    };
  });
}

/**
 * The most frequent color that focus added to the crop. In forced colors the
 * computed outline color need not match paint, so the ring color is read from
 * pixels.
 */
function paintedRingColor(beforeBytes, afterBytes) {
  const before = PNG.sync.read(beforeBytes);
  const after = PNG.sync.read(afterBytes);
  expect([after.width, after.height], "Focused crop size").toEqual([
    before.width,
    before.height,
  ]);
  const changed = [];
  for (let y = 0; y < after.height; y += 1)
    for (let x = 0; x < after.width; x += 1) {
      const color = pixelAt(after, x, y);
      if (!colorsMatch(color, pixelAt(before, x, y))) changed.push(color);
    }
  expect(changed.length, "Keyboard focus must change pixels").toBeGreaterThan(
    0,
  );
  return mostFrequent(changed);
}

/** The page color at the crop's top-left corner, outside the button. */
const cornerColor = (bytes) => pixelAt(PNG.sync.read(bytes), 0, 0);

/**
 * Scenario: with forced colors active (emulated, or an installed Windows
 * palette), inspect the open and a closed button, then Tab to each.
 * Expected: each button keeps a boundary with at least 3:1 contrast with the
 * page, the icons still show minus and plus, and focus paints a ring in a
 * system color with at least 3:1 contrast with the page.
 */
export async function expectForcedColorsKeepButtonsAndFocus(page) {
  await expectForcedColorsApplied(page);
  const before = await unfocusedImages(page);
  for (const index of [0, 1]) {
    expectBoundaryContrast(before[index], cornerColor(before[index]), {
      inset: buttonCropMargin,
    });
  }
  await expectStateShapes(page, buttonAt(page, 0), buttonAt(page, 1));
  await page.locator("#before-accordion").focus();
  for (const index of [0, 1]) {
    await page.keyboard.press("Tab");
    await expectFocusedControl(page, panelIds()[index]);
    const after = await buttonImage(page, buttonAt(page, index));
    const ring = paintedRingColor(before[index], after);
    expectPaintedFocus(before[index], after, ring);
    const background = cornerColor(before[index]);
    expect(
      contrast(ring, background),
      `Forced colors focus ring rgb(${ring.join(", ")}) on rgb(${background.join(", ")})`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  }
}
