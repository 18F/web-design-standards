import { expect } from "vitest";
import { PNG } from "pngjs";
import { contrast, nonTextContrastMinimum } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { capture, mostFrequent, pixelAt } from "#support/pixels.mjs";

/**
 * Width of the ring around each icon's box that the page color is read from.
 * Text starts more than 6px right of the icon (6.8px at the default size) and
 * items are 12px apart, so the ring holds only page.
 */
const ringWidth = 3;
/** The least contrast with the page that counts a pixel as icon ink. */
const iconInkContrast = 1.5;
/**
 * A 24px check or cancel circle paints about 290 ink pixels and a missing
 * sprite none, so an icon at any size paints well over this.
 */
const minimumInk = 40;
/**
 * Once aligned to the nearest pixel, two check circles share every ink pixel,
 * and a check and a cancel circle differ in 13% to 17% of their ink.
 */
const sameShapeDifference = 0.05;
const differentShapeDifference = 0.1;
/** How far, in pixels, masks are shifted to align them before comparing. */
const alignment = 1;

const icons = (page) => page.locator(".usa-icon-list__icon .usa-icon");

/** The text of item `index`, for failure messages. */
const itemText = (page, index) =>
  page
    .locator(".usa-icon-list__content")
    .nth(index)
    .evaluate((content) =>
      content.textContent.replace(/\s+/g, " ").trim().slice(0, 40),
    );

/**
 * The painted icon of `icon`, read from a screenshot of its box and a ring
 * around it: the page color (the ring's most frequent color, so it also holds
 * in forced colors), the number of ink pixels, the ink color with the most
 * contrast and its ratio, and the ink mask, one string of `#` and `.` per
 * row. Ink is any pixel inside the box with at least 1.5:1 contrast with the
 * page, whatever its hue. `screenshot` takes the page and a CSS pixel clip,
 * as `capture` does.
 */
async function iconPaint(page, icon, screenshot) {
  await icon.evaluate((element) =>
    element.scrollIntoView({ block: "center", inline: "nearest" }),
  );
  const box = await icon.boundingBox();
  expect(box, "Icon bounds").not.toBeNull();
  const left = Math.floor(box.x) - ringWidth;
  const top = Math.floor(box.y) - ringWidth;
  const png = PNG.sync.read(
    await screenshot(page, {
      x: left,
      y: top,
      width: Math.ceil(box.x + box.width) + ringWidth - left,
      height: Math.ceil(box.y + box.height) + ringWidth - top,
    }),
  );
  const ring = [];
  const inside = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) {
      const edge =
        x < ringWidth ||
        y < ringWidth ||
        x >= png.width - ringWidth ||
        y >= png.height - ringWidth;
      (edge ? ring : inside).push({ x, y, color: pixelAt(png, x, y) });
    }
  const background = mostFrequent(ring.map(({ color }) => color));
  const ink = inside.filter(
    ({ color }) => contrast(color, background) >= iconInkContrast,
  );
  const strongest = ink.reduce(
    (best, { color }) =>
      contrast(color, background) > contrast(best, background) ? color : best,
    background,
  );
  const inked = new Set(ink.map(({ x, y }) => `${x},${y}`));
  const mask = [];
  for (let y = ringWidth; y < png.height - ringWidth; y += 1) {
    let row = "";
    for (let x = ringWidth; x < png.width - ringWidth; x += 1)
      row += inked.has(`${x},${y}`) ? "#" : ".";
    mask.push(row);
  }
  return {
    ink: ink.length,
    color: strongest,
    background,
    ratio: contrast(strongest, background),
    mask,
  };
}

/**
 * There are `count` icons, and each paints at least 40 ink pixels whose
 * strongest color has at least 3:1 contrast with the page around it. `state`
 * names the state under test in failure messages, and `screenshot` replaces
 * `capture` under browser zoom.
 */
export async function expectIconsVisible(
  page,
  count,
  { state, screenshot = capture } = {},
) {
  const all = await icons(page).all();
  expect(all.length, "Icon count").toBe(count);
  for (const [index, icon] of all.entries()) {
    const label = `Icon ${index + 1} (${await itemText(page, index)})${state ? ` ${state}` : ""}`;
    const paint = await iconPaint(page, icon, screenshot);
    expect(
      paint.ink,
      `${label} must paint visible pixels`,
    ).toBeGreaterThanOrEqual(minimumInk);
    expect(
      paint.ratio,
      `${label} contrast, rgb(${paint.color.join(", ")}) on rgb(${paint.background.join(", ")})`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  }
}

/**
 * The share of pixels inked in one mask but not the other, out of the pixels
 * inked in either, with `second` shifted by `dx` and `dy` pixels.
 */
function shiftedDifference(first, second, dx, dy) {
  let either = 0;
  let differ = 0;
  for (const [y, row] of first.entries())
    for (const [x, pixel] of [...row].entries()) {
      const one = pixel === "#";
      const other = second[y + dy]?.[x + dx] === "#";
      if (one || other) either += 1;
      if (one !== other) differ += 1;
    }
  return either ? differ / either : 0;
}

/**
 * The difference between two ink masks at their best alignment: icons at
 * fractional positions round to boxes up to a pixel apart.
 */
function maskDifference(first, second) {
  const shifts = [];
  for (let dx = -alignment; dx <= alignment; dx += 1)
    for (let dy = -alignment; dy <= alignment; dy += 1)
      shifts.push(shiftedDifference(first, second, dx, dy));
  return Math.min(...shifts);
}

/**
 * The default story's icons by shape alone: the two do items (check circles)
 * share one ink mask, and the don't item (a cancel circle) differs from both
 * in at least 10% of their ink. A mask ignores hue, so the difference holds
 * without color.
 */
export async function expectDoAndDontShapesDiffer(page) {
  const all = await icons(page).all();
  expect(all.length, "Icon count").toBe(3);
  const masks = [];
  for (const icon of all)
    masks.push((await iconPaint(page, icon, capture)).mask);
  const masksText = `Masks:\n${masks.map((mask) => mask.join("\n")).join("\n\n")}`;
  expect(
    maskDifference(masks[0], masks[1]),
    `Shape difference between the two do icons. ${masksText}`,
  ).toBeLessThanOrEqual(sameShapeDifference);
  for (const index of [0, 1])
    expect(
      maskDifference(masks[index], masks[2]),
      `Shape difference between do icon ${index + 1} and the don't icon. ${masksText}`,
    ).toBeGreaterThanOrEqual(differentShapeDifference);
}

/**
 * Scenario: forced colors are active, emulated or from an installed Windows
 * palette.
 * Expected: the browser substitutes system colors, and each of the `count`
 * icons paints with at least 3:1 contrast with the page around it.
 */
export async function expectForcedColorsKeepIcons(page, count) {
  await expectForcedColorsApplied(page);
  await expectIconsVisible(page, count, { state: "in forced colors" });
}
