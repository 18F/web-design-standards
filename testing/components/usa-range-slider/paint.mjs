import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  expectBoundaryContrast,
  expectFocusRingContrast,
  expectFocusRingPainted,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectFocus } from "#support/focus.mjs";
import { capture, colorsMatch, fieldCrop, pixelAt } from "#support/pixels.mjs";
import {
  sliderId,
  sliderLocator,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

/**
 * Pixels around the track and thumb boxes that the boundary crops include,
 * so the painted edge sits inside each crop.
 */
const boundaryMargin = 2;

/**
 * The boundary check reads this many pixels inward from each crop edge. The
 * track's pill ends and the thumb circle curve up to two pixels inward within
 * the middle third of a side, where the check samples.
 */
const edgeBand = boundaryMargin + 2;

/**
 * Where the unfocused slider paints its track and thumb, in page coordinates,
 * read from a screenshot of the slider's box. Rows painted across more than
 * half the box are the track. USWDS draws the thumb as a circle taller than
 * the track: the widest painted run above the track gives its center column,
 * and that column's first and last painted rows give its diameter.
 */
export async function trackAndThumb(page) {
  const slider = sliderLocator(page);
  await slider.evaluate((element) => element.blur());
  const clip = await fieldCrop(slider, 0);
  const png = PNG.sync.read(await capture(page, clip));
  const background = pixelAt(png, 0, 0);
  const painted = (x, y) => !colorsMatch(pixelAt(png, x, y), background);
  const paintedColumns = (y) =>
    Array.from({ length: png.width }, (_, x) => x).filter((x) => painted(x, y));
  const rows = Array.from({ length: png.height }, (_, y) => paintedColumns(y));
  const trackRows = rows.flatMap((columns, y) =>
    columns.length > png.width / 2 ? [y] : [],
  );
  expect(trackRows.length, "Painted track rows").toBeGreaterThan(0);
  const trackTop = trackRows[0];
  const trackBottom = trackRows.at(-1);
  const trackColumns = rows[Math.floor((trackTop + trackBottom) / 2)];
  const thumbRows = rows
    .slice(0, trackTop)
    .flatMap((columns, y) => (columns.length ? [y] : []));
  expect(
    thumbRows.length,
    "Painted thumb rows above the track",
  ).toBeGreaterThan(0);
  const widest = rows
    .slice(0, trackTop)
    .reduce((best, columns) =>
      columns.length &&
      columns.at(-1) - columns[0] > (best.at(-1) ?? 0) - (best[0] ?? 0)
        ? columns
        : best,
    );
  const thumbCenter = Math.floor((widest[0] + widest.at(-1)) / 2);
  const thumbColumn = rows.flatMap((columns, y) =>
    painted(thumbCenter, y) ? [y] : [],
  );
  const thumbTop = thumbRows[0];
  const thumbBottom = thumbColumn.at(-1);
  const thumbRadius = Math.floor((thumbBottom - thumbTop) / 2);
  const box = (left, top, right, bottom) => ({
    x: clip.x + left,
    y: clip.y + top,
    width: right - left + 1,
    height: bottom - top + 1,
  });
  return {
    track: box(trackColumns[0], trackTop, trackColumns.at(-1), trackBottom),
    thumb: box(
      thumbCenter - thumbRadius,
      thumbTop,
      thumbCenter + thumbRadius,
      thumbBottom,
    ),
  };
}

const around = (box, margin) => ({
  x: box.x - margin,
  y: box.y - margin,
  width: box.width + 2 * margin,
  height: box.height + 2 * margin,
});

/** The share of the track where a click or tap sets the value to 80. */
export const eightyPercent = 0.8;

/** A point on the track's middle row at `share` of its length. */
export async function trackPoint(page, share) {
  const { track } = await trackAndThumb(page);
  return { x: track.x + track.width * share, y: track.y + track.height / 2 };
}

/** The middle of a box, where a pointer grabs the thumb. */
export const middleOf = (box) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

/**
 * The colors a disabled slider can change: the track fill and border beside
 * the thumb, and the thumb fill.
 */
export async function sliderSurfaces(page) {
  const { track, thumb } = await trackAndThumb(page);
  const clip = await fieldCrop(sliderLocator(page), 0);
  const png = PNG.sync.read(await capture(page, clip));
  const at = (x, y) =>
    pixelAt(png, Math.round(x - clip.x), Math.round(y - clip.y));
  const beside = track.x + track.width * 0.75;
  return {
    trackFill: at(beside, track.y + track.height / 2),
    trackBorder: at(beside, track.y + 1),
    thumbFill: at(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2),
  };
}

/**
 * Every side of the track and of the thumb paints pixels that contrast at
 * least 3:1 with the page background, and every side of the thumb also
 * contrasts with the track fill it sits on.
 */
export async function expectTrackAndThumbContrast(page) {
  const { background } = await solidColors(sliderLocator(page).locator(".."));
  const { track, thumb } = await trackAndThumb(page);
  const { trackFill } = await sliderSurfaces(page);
  expectBoundaryContrast(
    await capture(page, around(track, boundaryMargin)),
    background,
    { band: edgeBand },
  );
  const thumbBytes = await capture(page, around(thumb, boundaryMargin));
  expectBoundaryContrast(thumbBytes, background, { band: edgeBand });
  expectBoundaryContrast(thumbBytes, trackFill, { band: edgeBand });
}

/**
 * Tab from the sentinel must paint the slider's computed outline on all four
 * sides, in a color that differs from its surroundings.
 */
export async function expectTabPaintsSliderRing(page) {
  await tabToSlider(page);
  await expectFocusRingPainted(page, sliderLocator(page));
}

/** The slider and its 4px outline, with room for antialiasing. */
const ringCrop = (page) => fieldCrop(sliderLocator(page), 6);

/**
 * Captures the unfocused slider, tabs to it, and expects the ring to contrast
 * at least 3:1 with the colors bordering it.
 */
export async function expectSliderRingContrast(page) {
  const clip = await ringCrop(page);
  await page.locator("#before-range-slider").focus();
  const before = await capture(page, clip);
  await page.keyboard.press("Tab");
  await expectFocus(page, sliderId);
  const color = await sliderLocator(page).evaluate(
    (element) => getComputedStyle(element).outlineColor,
  );
  expectFocusRingContrast(before, await capture(page, clip), rgb(color));
}
