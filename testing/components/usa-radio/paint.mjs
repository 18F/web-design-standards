import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  contrast,
  expectTextContrast,
  nonTextContrastMinimum,
  rgb,
} from "#support/color.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  capture,
  colorsMatch,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";
import {
  enabledIndices,
  inputAt,
  labelAt,
} from "#components/usa-radio/example.mjs";

const indicatorPadding = 10;
const spokes = Array.from({ length: 16 }, (_, index) => (index * Math.PI) / 8);
/**
 * radioIndicatorCrop leaves 10px around the circle. The focus ring sits 4px
 * outside the circle and is 4px wide, so widen the crop to sample the color
 * just beyond the ring as well as the gap inside it.
 */
const ringPadding = 8;

/**
 * The crop follows the actual ::before circle, including its shadow and focus.
 * Square-corner pixels outside the circle cannot satisfy a radial check.
 */
export async function radioIndicatorCrop(label) {
  return label.evaluate((element, inset) => {
    const bounds = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const indicator = getComputedStyle(element, "::before");
    if (indicator.position !== "absolute" || indicator.transform !== "none")
      throw new Error("The radio crop requires an untransformed indicator");
    const number = (value) => {
      const parsed = Number.parseFloat(value);
      if (!Number.isFinite(parsed))
        throw new Error(`Unresolved radio indicator dimension: ${value}`);
      return parsed;
    };
    const width = number(indicator.width);
    const height = number(indicator.height);
    if (Math.abs(width - height) > 1 || width < 12)
      throw new Error("The radio indicator must have a measurable square box");
    const x =
      bounds.x +
      number(style.borderLeftWidth) +
      number(indicator.left) +
      number(indicator.marginLeft);
    const y =
      bounds.y +
      number(style.borderTopWidth) +
      number(indicator.top) +
      number(indicator.marginTop);
    return {
      // Screenshot clips use whole pixels. Nearest-pixel positioning keeps
      // a fractionally placed circle centered in the crop for radial sampling.
      x: Math.round(x - inset),
      y: Math.round(y - inset),
      width: Math.ceil(width + inset * 2),
      height: Math.ceil(height + inset * 2),
    };
  }, indicatorPadding);
}

function readCircle(bytes) {
  const png = PNG.sync.read(bytes);
  expect(png.width).toBeGreaterThan(2 * indicatorPadding + 11);
  expect(Math.abs(png.width - png.height)).toBeLessThanOrEqual(1);
  return {
    png,
    cx: (png.width - 1) / 2,
    cy: (png.height - 1) / 2,
    radius: (png.width - 2 * indicatorPadding) / 2,
  };
}

/**
 * The first painted edge must sit at nearly the same distance in every
 * direction. A square's diagonal corners are farther out than its side edges.
 */
export function expectCircularBoundary(bytes) {
  const circle = readCircle(bytes);
  const center = pixelAt(circle.png, circle.cx, circle.cy);
  const corner = pixelAt(circle.png, 0, 0);
  const edges = spokes.map((angle) =>
    firstEdge(
      circle,
      angle,
      (origin, color) => contrast(origin, color) >= nonTextContrastMinimum,
    ),
  );
  expect(
    edges.every(Boolean),
    "The radio boundary must be painted on every radial spoke",
  ).toBe(true);
  const distances = edges.map((edge) => edge.distance);
  expect(
    Math.max(...distances) - Math.min(...distances),
    "The radio boundary must have circular radial geometry",
  ).toBeLessThanOrEqual(1.5);
  expect(Math.min(...distances)).toBeGreaterThanOrEqual(circle.radius - 3);
  expect(Math.max(...distances)).toBeLessThanOrEqual(circle.radius + 3);
  const visible =
    contrast(center, corner) >= nonTextContrastMinimum ||
    edges.some(
      ({ color }) => contrast(color, corner) >= nonTextContrastMinimum,
    );
  expect(
    visible,
    "The painted radio circle must contrast with its surrounding pixels",
  ).toBe(true);
}

export function expectCircularFocus(beforeBytes, afterBytes, color) {
  const before = readCircle(beforeBytes);
  const after = readCircle(afterBytes);
  expect([after.png.width, after.png.height]).toEqual([
    before.png.width,
    before.png.height,
  ]);
  const painted = spokes.filter((angle) =>
    [4, 5, 6, 7, 8, 9].some((outside) => {
      const distance = after.radius + outside;
      const x = after.cx + distance * Math.cos(angle);
      const y = after.cy + distance * Math.sin(angle);
      const matches = (png) => colorsMatch(pixelAt(png, x, y), color, 6);
      return matches(after.png) && !matches(before.png);
    }),
  ).length;
  expect(
    painted,
    "Keyboard focus must paint a circular ring on at least 12 radial spokes",
  ).toBeGreaterThanOrEqual(12);
}

/**
 * Discard hue before comparing state shapes. This is a grayscale paint
 * threshold, not the WCAG contrast calculation used separately below.
 */
const colorDifference = (first, second) =>
  Math.abs(
    0.2126 * (first[0] - second[0]) +
      0.7152 * (first[1] - second[1]) +
      0.0722 * (first[2] - second[2]),
  );

function firstEdge(circle, angle, isPainted) {
  const center = pixelAt(circle.png, circle.cx, circle.cy);
  for (let distance = 2; distance <= circle.radius + 6; distance += 0.5) {
    const color = pixelAt(
      circle.png,
      circle.cx + distance * Math.cos(angle),
      circle.cy + distance * Math.sin(angle),
    );
    if (isPainted(center, color)) return { distance, color };
  }
  return undefined;
}

/**
 * A paint/shape check only. Disabled controls have no WCAG contrast minimum.
 */
export function expectSelectedDotShape(selectedBytes, unselectedBytes) {
  const selected = readCircle(selectedBytes);
  const unselected = readCircle(unselectedBytes);
  expect([selected.png.width, selected.png.height]).toEqual([
    unselected.png.width,
    unselected.png.height,
  ]);
  const center = pixelAt(selected.png, selected.cx, selected.cy);
  const emptyCenter = pixelAt(unselected.png, unselected.cx, unselected.cy);
  expect(
    colorDifference(center, emptyCenter),
    "Selected radio center must differ from the empty center",
  ).toBeGreaterThan(12);
  const dotSpokes = spokes.filter((angle) => {
    const changed = (origin, color) => colorDifference(origin, color) > 12;
    const selectedEdge = firstEdge(selected, angle, changed);
    const emptyEdge = firstEdge(unselected, angle, changed);
    return (
      selectedEdge &&
      emptyEdge &&
      selectedEdge.distance + 1 <= emptyEdge.distance
    );
  }).length;
  expect(
    dotSpokes,
    "Selected radio must have a distinct circular inset ring around its center dot",
  ).toBeGreaterThanOrEqual(12);
}

/**
 * Apply the 3:1 requirement only to active controls. The shape check above
 * also prevents a stray dark pixel from satisfying this contrast threshold.
 */
export function expectSelectedDotContrast(selectedBytes, unselectedBytes) {
  expectSelectedDotShape(selectedBytes, unselectedBytes);
  const selected = readCircle(selectedBytes);
  const unselected = readCircle(unselectedBytes);
  const center = pixelAt(selected.png, selected.cx, selected.cy);
  const emptyCenter = pixelAt(unselected.png, unselected.cx, unselected.cy);
  expect(
    contrast(center, emptyCenter),
    "Active selected radio center contrast",
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  const contrastingRing = spokes.filter((angle) =>
    Boolean(
      firstEdge(
        selected,
        angle,
        (origin, color) => contrast(origin, color) >= nonTextContrastMinimum,
      ),
    ),
  ).length;
  expect(
    contrastingRing,
    "Active radio center must contrast with its inset ring",
  ).toBeGreaterThanOrEqual(12);
}

/** A screenshot of a label's indicator circle in its radioIndicatorCrop. */
export const indicatorImage = async (page, label) =>
  capture(page, await radioIndicatorCrop(label));

/**
 * A radioIndicatorCrop widened to hold the focus ring and the color beyond it.
 */
export async function focusRingCrop(label) {
  const crop = await radioIndicatorCrop(label);
  return {
    x: crop.x - ringPadding,
    y: crop.y - ringPadding,
    width: crop.width + ringPadding * 2,
    height: crop.height + ringPadding * 2,
  };
}

/**
 * Walks outward on each spoke from the circle boundary, finds the pixels that
 * match the computed outline color and samples the pixels just inside and just
 * outside that ring. Each side reports its most frequent color, so an
 * antialiased pixel on one spoke cannot stand in for the adjacent background.
 */
function focusRingColors(bytes, ring) {
  const png = PNG.sync.read(bytes);
  const cx = (png.width - 1) / 2;
  const cy = (png.height - 1) / 2;
  const radius = (png.width - 2 * (indicatorPadding + ringPadding)) / 2;
  expect(radius, "The focus ring crop must contain the circle").toBeGreaterThan(
    5,
  );
  const inside = [];
  const outside = [];
  for (const angle of spokes) {
    const at = (distance) =>
      pixelAt(
        png,
        cx + distance * Math.cos(angle),
        cy + distance * Math.sin(angle),
      );
    const ringDistances = [];
    for (let distance = radius + 2; distance <= radius + 14; distance += 0.5) {
      const color = at(distance);
      if (colorsMatch(color, ring, 6)) ringDistances.push(distance);
    }
    if (!ringDistances.length) continue;
    inside.push(at(Math.min(...ringDistances) - 1.5));
    outside.push(at(Math.max(...ringDistances) + 1.5));
  }
  return {
    painted: inside.length,
    inside: inside.length ? mostFrequent(inside) : undefined,
    outside: outside.length ? mostFrequent(outside) : undefined,
  };
}

/**
 * A circular focus ring in a focusRingCrop contrasts 3:1 with the colors just
 * inside and just outside it, sampled along radial spokes. Needs no unfocused
 * screenshot, so it also measures a ring that is already painted.
 */
export function expectCircularFocusRingContrast(bytes, ring) {
  const colors = focusRingColors(bytes, ring);
  expect(
    colors.painted,
    "Keyboard focus must paint the outline color on at least 12 radial spokes",
  ).toBeGreaterThanOrEqual(12);
  for (const side of ["inside", "outside"]) {
    expect(
      contrast(ring, colors[side]),
      `Focus ring contrast with the color ${side} it: rgb(${ring.slice(0, 3).join(",")}) against rgb(${colors[side].join(",")})`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  }
}

/** The unchecked option compared against a selected one. */
export const emptyIndexFor = (selectedIndex) => (selectedIndex === 0 ? 1 : 0);

export const selectedAndEmpty = async (page, selectedIndex = 0) => ({
  selected: await indicatorImage(page, labelAt(page, selectedIndex)),
  empty: await indicatorImage(
    page,
    labelAt(page, emptyIndexFor(selectedIndex)),
  ),
});

export async function expectEnabledTextContrast(page) {
  await expectTextContrast(page.locator("legend").first());
  for (const index of enabledIndices) {
    const label = labelAt(page, index);
    await expectTextContrast(label);
    for (const description of await label
      .locator(
        ".usa-checkbox__label-description, .usa-radio__label-description",
      )
      .all()) {
      await expectTextContrast(description);
    }
  }
}

export async function expectTextContrastWhileHoveringEachLabel(page) {
  for (const hoverIndex of enabledIndices) {
    await labelAt(page, hoverIndex).hover();
    await expectEnabledTextContrast(page);
  }
}

export async function expectFocusPaint(page, index, move) {
  const label = labelAt(page, index);
  const before = await indicatorImage(page, label);
  await move();
  await expectFocusedPaint(page, index, before);
}

export async function expectFocusedPaint(page, index, before) {
  const input = inputAt(page, index);
  const label = labelAt(page, index);
  expect(
    await isFocused(input),
    `Keyboard focus must reach enabled radio ${index + 1}`,
  ).toBe(true);
  const outline = await label.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return {
      color: style.outlineColor,
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
    };
  });
  expect(outline.width, "Focused radio outline width").toBeGreaterThan(0);
  expect(outline.style, "Focused radio outline style").not.toBe("none");
  expectCircularFocus(
    before,
    await indicatorImage(page, label),
    rgb(outline.color),
  );
}

/**
 * Clicks an option's label, then moves pointer and focus away so the
 * indicator is sampled idle.
 */
export async function selectByClick(page, index) {
  await labelAt(page, index).click();
  expect(await inputAt(page, index).isChecked()).toBe(true);
  await page.mouse.move(0, 0);
  await page.locator("#before-radio").focus();
}

export async function expectEmptyUnchecked(page, selectedIndex) {
  expect(await inputAt(page, emptyIndexFor(selectedIndex)).isChecked()).toBe(
    false,
  );
}

/**
 * Seeds the middle selection, Tabs into the group and presses `key`. The seed
 * is test-only initial state, as in the aria-disabled keyboard tests: neither
 * events nor source are repaired. Selection need not change and focus need not
 * move.
 */
export async function expectFocusPaintAfterArrow(page, key) {
  await inputAt(page, 1).evaluate((input) => {
    input.checked = true;
  });
  await page.locator("#before-radio").focus();
  const before = [];
  for (const index of enabledIndices)
    before.push(await indicatorImage(page, labelAt(page, index)));
  await page.keyboard.press("Tab");
  expect(await isFocused(inputAt(page, 1))).toBe(true);
  await page.keyboard.press(key);
  const focusedIndex = await page
    .locator('input[type="radio"]')
    .evaluateAll((inputs) => inputs.indexOf(document.activeElement));
  expect(enabledIndices).toContain(focusedIndex);
  await expectFocusedPaint(page, focusedIndex, before[focusedIndex]);
}
