import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  composite,
  contrast,
  expectBoundaryContrast,
  expectFocusRingContrast,
  expectTabPaintsFieldRing,
  nonTextContrastMinimum,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectFocus } from "#support/focus.mjs";
import { capture, fieldCrop, mostFrequent, pixelAt } from "#support/pixels.mjs";
import {
  affix,
  before,
  group,
  input,
  label,
  previousStop,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/**
 * A pixel counts as ink when it contrasts at least 3:1 with the field's
 * background, so faint antialiased glyph edges do not widen the measured text.
 */
const inkContrast = 3;

/**
 * Test-only styles that paint only the typed value, or only the affix.
 * `forced-color-adjust` keeps the transparent text under forced colors.
 */
const valueOnly =
  ".usa-input-prefix, .usa-input-suffix { visibility: hidden !important; } .usa-input-group input { caret-color: transparent !important; }";
const affixOnly =
  ".usa-input-group input { forced-color-adjust: none !important; color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; }";

/**
 * The field's padding box in viewport pixels, rounded inward and inset 1px,
 * so the group border a fractional edge rasterizes into the field stays out.
 */
async function paddingCrop(field) {
  const bounds = await field.boundingBox();
  expect(bounds, "Field bounds").not.toBeNull();
  const border = await field.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      left: Number.parseFloat(style.borderLeftWidth),
      right: Number.parseFloat(style.borderRightWidth),
      top: Number.parseFloat(style.borderTopWidth),
      bottom: Number.parseFloat(style.borderBottomWidth),
    };
  });
  const x = Math.ceil(bounds.x + border.left) + 1;
  const y = Math.ceil(bounds.y + border.top) + 1;
  return {
    x,
    y,
    width: Math.floor(bounds.x + bounds.width - border.right) - 1 - x,
    height: Math.floor(bounds.y + bounds.height - border.bottom) - 1 - y,
  };
}

/**
 * The bounds of every pixel in `bytes` that contrasts at least 3:1 with the
 * crop's most frequent color, or null when nothing does.
 */
function inkBounds(bytes) {
  const image = PNG.sync.read(bytes);
  const pixels = [];
  for (let y = 0; y < image.height; y += 1)
    for (let x = 0; x < image.width; x += 1)
      pixels.push({ x, y, color: pixelAt(image, x, y) });
  const background = mostFrequent(pixels.map(({ color }) => color));
  const ink = pixels.filter(
    ({ color }) => contrast(color, background) >= inkContrast,
  );
  if (ink.length === 0) return null;
  const xs = ink.map(({ x }) => x);
  const ys = ink.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    cropWidth: image.width,
  };
}

/** Screenshots `clip` with the test-only `css` applied, then removes it. */
async function captureWith(page, clip, css, screenshot) {
  const style = await page.addStyleTag({ content: css });
  try {
    return await screenshot(page, clip);
  } finally {
    await style.evaluate((element) => element.remove());
  }
}

/** The affix as failure messages name it. */
const affixName = (field) =>
  field.affix === "prefix" ? "prefix icon" : "suffix";

/**
 * Inside the field of `field`, the prefix icon paints wholly before the
 * typed value's first glyph, or the suffix wholly after its last, on the
 * value's line and inside the field, so the affix and the value never
 * overprint. The typed value and the affix are measured in separate
 * screenshots. `screenshot` takes the page and a viewport clip and returns a
 * PNG of it at any one scale, such as device pixels under browser zoom.
 */
export async function expectAffixClearOfValue(
  page,
  field,
  { screenshot = capture } = {},
) {
  const element = input(page, field);
  await element.scrollIntoViewIfNeeded();
  expect(
    (await element.inputValue()).length,
    "Typed characters",
  ).toBeGreaterThan(0);
  const clip = await paddingCrop(element);
  const value = inkBounds(await captureWith(page, clip, valueOnly, screenshot));
  const mark = inkBounds(await captureWith(page, clip, affixOnly, screenshot));
  const name = affixName(field);
  expect(value, "The typed value must paint visible pixels").not.toBeNull();
  expect(mark, `The ${name} must paint visible pixels`).not.toBeNull();
  const geometry = `value ${JSON.stringify(value)}, ${name} ${JSON.stringify(mark)}`;
  if (field.affix === "prefix")
    expect(
      mark.right,
      `The prefix icon must paint before the typed text: ${geometry}`,
    ).toBeLessThan(value.left);
  else
    expect(
      mark.left,
      `The suffix must paint after the typed text: ${geometry}`,
    ).toBeGreaterThan(value.right);
  expect(
    mark.top <= value.bottom && mark.bottom >= value.top,
    `The ${name} must sit on the typed text's line: ${geometry}`,
  ).toBe(true);
  expect(
    mark.left > 0 && mark.right < mark.cropWidth - 1,
    `The ${name} must paint inside the field: ${geometry}`,
  ).toBe(true);
}

/** The label, the typed text and, for the weight field, the suffix. */
export const textParts = (page, field) => [
  label(page, field),
  input(page, field),
  ...(field.affix === "suffix" ? [affix(page, field)] : []),
];

/**
 * Margin around the group for ring screenshots. The widest ring, on the
 * field in its error state, ends 4px outside the group, and 4px more holds
 * the colors beyond it.
 */
const ringCropMargin = 8;

/**
 * Screenshots the group of `field` while the element whose id is `previous`
 * holds focus and again after Tab moves focus to the field, then expects
 * every prevalent color next to the painted ring, inside and outside, to
 * have at least 3:1 contrast with it. The ring color is composited over the
 * page, so a translucent system color compares with real pixels.
 */
export async function expectRingContrast(
  page,
  field,
  { previous = before } = {},
) {
  const element = input(page, field);
  await page.locator(`#${previous}`).focus();
  const clip = await fieldCrop(group(page, field), ringCropMargin);
  const unfocused = await capture(page, clip);
  await page.keyboard.press("Tab");
  await expectFocus(page, field.id);
  const outline = await element.evaluate((node) => {
    const style = getComputedStyle(node);
    return { style: style.outlineStyle, color: style.outlineColor };
  });
  expect(outline.style, "The focused field must paint a focus ring").not.toBe(
    "none",
  );
  const { background } = await solidColors(group(page, field).locator(".."));
  return expectFocusRingContrast(
    unfocused,
    await capture(page, clip),
    composite(rgb(outline.color), background),
  );
}

/** Margin around the group, in px, that the boundary crop includes. */
const boundaryInset = 2;

/** The background color around the group of `field`. */
const pageBackground = async (page, field) =>
  (await solidColors(group(page, field).locator(".."))).background;

/**
 * The middle of every side of the group of `field` paints pixels with at
 * least 3:1 contrast against the page, whatever color draws them, so the
 * check also measures system colors.
 */
export async function expectGroupBoundaryContrast(page, field) {
  const crop = await fieldCrop(group(page, field), boundaryInset);
  expectBoundaryContrast(
    await capture(page, crop),
    await pageBackground(page, field),
    { inset: boundaryInset },
  );
}

/**
 * Tab from the stop before `field` paints a complete ring around it in its
 * outline color, and that color has at least 3:1 contrast with the page. The
 * ring may meet a border drawn in the same system color, which only thickens
 * it.
 */
export async function expectRingAgainstPage(page, field) {
  const ring = await expectTabPaintsFieldRing(page, field, {
    previous: previousStop(field),
  });
  expect(
    contrast(ring, await pageBackground(page, field)),
    `${field.id} focus ring contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}
