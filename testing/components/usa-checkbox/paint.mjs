import { expect } from "vitest";
import { PNG } from "pngjs";
import { contrast, nonTextContrastMinimum, rgb } from "#support/color.mjs";
import { expectFocus, pressTimes, tabTo } from "#support/focus.mjs";
import {
  capture,
  colorsMatch,
  expectPaintedFocus,
  focusCrop,
  pixelAt,
} from "#support/pixels.mjs";

export async function indicatorCrop(label) {
  return label.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const labelStyle = getComputedStyle(element);
    const indicator = getComputedStyle(element, "::before");
    if (
      indicator.position !== "absolute" ||
      indicator.transform !== "none" ||
      labelStyle.transform !== "none"
    ) {
      throw new Error(
        "The indicator crop requires the untransformed USWDS pseudo-element",
      );
    }
    const number = (value) => {
      const parsed = Number.parseFloat(value);
      if (!Number.isFinite(parsed))
        throw new Error(`Unresolved indicator dimension: ${value}`);
      return parsed;
    };
    // Exclude the two-pixel boundary and rounded corners. A control's outline
    // cannot satisfy an assertion about the symbol painted inside it.
    return {
      x: Math.ceil(
        bounds.x +
          number(labelStyle.borderLeftWidth) +
          number(indicator.left) +
          number(indicator.marginLeft) +
          2,
      ),
      y: Math.ceil(
        bounds.y +
          number(labelStyle.borderTopWidth) +
          number(indicator.top) +
          number(indicator.marginTop) +
          2,
      ),
      width: Math.floor(number(indicator.width) - 5),
      height: Math.floor(number(indicator.height) - 5),
    };
  });
}

/**
 * A small crop around the actual ::before box includes its outer box-shadow.
 * Unlike a computed-style check, this detects a missing or covered boundary.
 */
export async function boundaryCrop(label) {
  return label.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const labelStyle = getComputedStyle(element);
    const indicator = getComputedStyle(element, "::before");
    if (
      indicator.position !== "absolute" ||
      indicator.transform !== "none" ||
      labelStyle.transform !== "none"
    )
      throw new Error(
        "The boundary crop requires the untransformed USWDS pseudo-element",
      );
    const number = (value) => {
      const parsed = Number.parseFloat(value);
      if (!Number.isFinite(parsed))
        throw new Error(`Unresolved boundary dimension: ${value}`);
      return parsed;
    };
    const x =
      bounds.x +
      number(labelStyle.borderLeftWidth) +
      number(indicator.left) +
      number(indicator.marginLeft);
    const y =
      bounds.y +
      number(labelStyle.borderTopWidth) +
      number(indicator.top) +
      number(indicator.marginTop);
    return {
      x: Math.floor(x - 4),
      y: Math.floor(y - 4),
      width: Math.ceil(number(indicator.width) + 8),
      height: Math.ceil(number(indicator.height) + 8),
    };
  });
}

export function expectPaintedBoundary(bytes, boundary) {
  const png = PNG.sync.read(bytes);
  expect(png.width).toBeGreaterThan(16);
  expect(png.height).toBeGreaterThan(16);
  const matches = (x, y) => colorsMatch(pixelAt(png, x, y), boundary);
  const middle = (size) => {
    const start = Math.ceil(size / 3);
    return Array.from(
      { length: Math.floor(size / 3) },
      (_, index) => start + index,
    );
  };
  // The USWDS boundary is a two-pixel, zero-blur shadow around the box. Scan
  // the central section of each outside edge, away from rounded corners. Four
  // continuous sides are a project check for USWDS, not a WCAG requirement.
  const horizontal = middle(png.width);
  const vertical = middle(png.height);
  const enough = (positions, sample) =>
    positions.filter((position) =>
      [1, 2, 3].some((offset) => sample(position, offset)),
    ).length >= Math.ceil(positions.length * 0.75);
  const sides = {
    top: enough(horizontal, (x, y) => matches(x, y)),
    bottom: enough(horizontal, (x, dy) => matches(x, png.height - 1 - dy)),
    left: enough(vertical, (y, x) => matches(x, y)),
    right: enough(vertical, (y, dx) => matches(png.width - 1 - dx, y)),
  };
  for (const [side, painted] of Object.entries(sides))
    expect(
      painted,
      `The ${side} edge of the checkbox boundary must be painted`,
    ).toBe(true);
}

export function expectPaintedSymbol(bytes, fill) {
  const png = PNG.sync.read(bytes);
  let visiblePixels = 0;
  let fillPixels = 0;
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) {
      const color = pixelAt(png, x, y);
      if (colorsMatch(color, fill)) fillPixels += 1;
      if (contrast(color, fill) >= nonTextContrastMinimum) visiblePixels += 1;
    }
  expect(
    fillPixels,
    "The expected control fill must also be visibly painted",
  ).toBeGreaterThanOrEqual((png.width * png.height) / 4);
  expect(
    visiblePixels,
    "The control symbol must paint contrasting pixels inside the boundary",
  ).toBeGreaterThanOrEqual(8);
}

export function symbolShape(bytes, fill) {
  const png = PNG.sync.read(bytes);
  const pixels = [];
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      if (contrast(pixelAt(png, x, y), fill) >= nonTextContrastMinimum)
        pixels.push({ x, y });
    }
  }
  return {
    pixels: pixels.length,
    width: pixels.length
      ? Math.max(...pixels.map(({ x }) => x)) -
        Math.min(...pixels.map(({ x }) => x)) +
        1
      : 0,
    height: pixels.length
      ? Math.max(...pixels.map(({ y }) => y)) -
        Math.min(...pixels.map(({ y }) => y)) +
        1
      : 0,
  };
}

/**
 * Discard hue and compare foreground geometry. Translation and subpixel
 * antialiasing cannot turn the tall checked glyph into a horizontal mixed bar.
 */
export function expectDistinctCheckboxShapes({ unchecked, checked, mixed }) {
  expect(
    unchecked.pixels,
    "An unchecked interior must have no state glyph",
  ).toBe(0);
  expect(
    checked.pixels,
    "Checked state must contain a visible glyph",
  ).toBeGreaterThanOrEqual(8);
  expect(
    mixed.pixels,
    "Mixed state must contain a visible glyph",
  ).toBeGreaterThanOrEqual(8);
  expect(checked.width).toBeGreaterThanOrEqual(8);
  expect(
    checked.height,
    "The checkmark must have vertical strokes",
  ).toBeGreaterThanOrEqual(6);
  expect(
    mixed.width,
    "The mixed mark must be a horizontal bar",
  ).toBeGreaterThanOrEqual(8);
  expect(mixed.height).toBeLessThanOrEqual(4);
  expect(
    checked.height - mixed.height,
    "Checked and mixed geometry must differ without their colors",
  ).toBeGreaterThanOrEqual(2);
}

/**
 * The boundary color of a label's ::before. USWDS draws the boundary with a
 * solid zero-blur spread shadow; a changed rendering technique is rejected so
 * no check can silently pass it.
 */
async function shadowBoundaryColor(label) {
  const shadow = await label.evaluate(
    (element) => getComputedStyle(element, "::before").boxShadow,
  );
  expect(shadow).toMatch(/^rgb\([^)]+\) 0px 0px 0px [1-9][\d.]*px$/);
  return rgb(shadow.match(/^rgb\([^)]+\)/)[0]);
}

/** The boundary color of a label's ::before, confirmed in screenshot pixels. */
export async function paintedShadowBoundary(page, label) {
  const boundary = await shadowBoundaryColor(label);
  expectPaintedBoundary(
    await capture(page, await boundaryCrop(label)),
    boundary,
  );
  return boundary;
}

/**
 * The shadow boundary of a label's ::before contrasts 3:1 with `background`
 * and is painted on all four sides.
 */
export async function expectShadowBoundaryContrast(page, label, background) {
  expect(
    contrast(await paintedShadowBoundary(page, label), background),
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

/**
 * Tabs from the sentinel until `target`, a checkbox Locator or selector, has
 * focus, in at most four presses (the most checkboxes any fixture puts before
 * a target).
 */
export const tabToCheckbox = (page, target) =>
  tabTo(page, target, { from: "#before-checkbox", limit: 4 });

/** Clicks the label only if the checkbox is not already in the wanted state. */
export async function setChecked(input, label, checked) {
  if ((await input.isChecked()) !== checked) await label.click();
}

/**
 * Tabs from the sentinel to the checkbox at `index` (every earlier checkbox
 * must be a tab stop) and expects a painted focus ring.
 */
export async function expectTabPaintsFocusRing(page, index = 0) {
  const input = page.locator(".usa-checkbox__input").nth(index);
  const label = page.locator(".usa-checkbox__label").nth(index);
  await page.locator("#before-checkbox").focus();
  const clip = await focusCrop(label);
  const before = await capture(page, clip);
  await pressTimes(page, "Tab", index + 1);
  await expectFocus(page, await input.getAttribute("id"));
  const outline = await label.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return {
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
      color: style.outlineColor,
    };
  });
  expect(outline.width).toBeGreaterThan(0);
  expect(outline.style).not.toBe("none");
  expectPaintedFocus(before, await capture(page, clip), rgb(outline.color));
}

/**
 * A focus ring painted in the page background color leaves no visible pixels.
 * forced-color-adjust keeps that color under forced colors, and applies in
 * both states so focus changes nothing but the ring.
 */
export const invisibleRing = (selector) => `
  ${selector} + .usa-checkbox__label::before {
    forced-color-adjust: none !important;
  }
  ${selector}:focus + .usa-checkbox__label::before {
    outline-color: rgb(255, 255, 255) !important;
  }
`;
