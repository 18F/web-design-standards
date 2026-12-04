import { expect } from "vitest";
import { PNG } from "pngjs";
import { contrast, nonTextContrastMinimum } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  capture,
  colorsMatch,
  expectPaintedFocus,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";
import {
  expectFocusedPart,
  scrollContainers,
  sortButtonFor,
  sortButtons,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/** Room around a control for its 4px focus ring and the pixels beyond it. */
const cropMargin = 6;

/** The least contrast with the header fill that counts a pixel as icon ink. */
const iconInkContrast = 1.5;

/**
 * Scrolls `locator` to the middle of the viewport and of its scroll
 * container, so neither edge clips a ring drawn outside its box. Focus alone
 * can leave a sort button at the container's edge (see the README).
 */
export const centerInView = (locator) =>
  locator.evaluate((element) =>
    element.scrollIntoView({ block: "center", inline: "center" }),
  );

/** A crop around `locator` with room for a ring drawn outside it. */
async function cropAround(locator, margin = cropMargin) {
  await centerInView(locator);
  const bounds = await locator.boundingBox();
  expect(bounds, "Control bounds").not.toBeNull();
  return {
    x: Math.floor(bounds.x - margin),
    y: Math.floor(bounds.y - margin),
    width: Math.ceil(bounds.width + margin * 2),
    height: Math.ceil(bounds.height + margin * 2),
  };
}

export const controlImage = async (page, locator) =>
  capture(page, await cropAround(locator));

/**
 * Screenshots of each control in `locators` with focus parked on the sentinel
 * before the table, so a later comparison isolates the ring focus adds.
 */
export async function unfocusedImages(page, locators) {
  await page.locator("#before-table").focus();
  const images = [];
  for (const locator of locators)
    images.push(await controlImage(page, locator));
  await page.locator("#before-table").focus();
  return images;
}

/** The visible header text of the column `button` sorts. */
export const columnOf = (button) =>
  button.evaluate((element) =>
    element.closest("th").textContent.replace(/\s+/g, " ").trim(),
  );

/**
 * The painted icon of a sort button, measured from a screenshot of the
 * button's own box: the header fill it sits on (the most frequent color, so
 * the measurement also holds in forced colors), its most contrasting ink
 * color and the ink width of each row. The button paints no fill or text of
 * its own, so every contrasting pixel is icon ink. The crop stays inside
 * the box, clear of a focus ring's antialiased inner edge.
 */
export async function paintedIcon(page, button) {
  const box = await cropAround(button, 0);
  const png = PNG.sync.read(
    await capture(page, {
      x: box.x + 2,
      y: box.y + 2,
      width: box.width - 4,
      height: box.height - 4,
    }),
  );
  const pixels = [];
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1) pixels.push(pixelAt(png, x, y));
  const background = mostFrequent(pixels);
  const rows = [];
  const ink = [];
  for (let y = 0; y < png.height; y += 1) {
    let width = 0;
    for (let x = 0; x < png.width; x += 1) {
      const color = pixelAt(png, x, y);
      if (contrast(color, background) < iconInkContrast) continue;
      width += 1;
      ink.push(color);
    }
    if (width > 0 || rows.length > 0) rows.push(width);
  }
  while (rows.at(-1) === 0) rows.pop();
  expect(ink.length, "The icon must paint visible pixels").toBeGreaterThan(20);
  const strongest = ink.reduce((best, color) =>
    contrast(color, background) > contrast(best, background) ? color : best,
  );
  // The icon's solid core: pixels matching its most contrasting color.
  expect(
    ink.filter((color) => colorsMatch(color, strongest)).length,
    "The icon must have a solid core",
  ).toBeGreaterThan(10);
  return {
    rows,
    color: strongest,
    background,
    ratio: contrast(strongest, background),
  };
}

/**
 * The three icons share one arrow: a 2px shaft with a head about five times
 * as wide. Ascending points up, descending down and unsorted both ways, so
 * the icon's shape, found from which end holds a head, tells the states
 * apart without color.
 */
export function iconShape({ rows }) {
  const widest = Math.max(...rows);
  const third = Math.floor(rows.length / 3);
  const head = (part) => Math.max(...part) >= widest * 0.6;
  const top = head(rows.slice(0, third));
  const bottom = head(rows.slice(-third));
  if (top && bottom) return "two-way arrow";
  if (top) return "up arrow";
  if (bottom) return "down arrow";
  return `unrecognized ${rows.join(" ")}`;
}

const shapeForSort = {
  ascending: "up arrow",
  descending: "down arrow",
};

/**
 * Each sort button in `table` shows the arrow for its column's aria-sort:
 * up for ascending, down for descending and two-way for unsorted.
 */
export async function expectIconShapesMatchSort(page, table) {
  const buttons = await sortButtons(table).all();
  expect(buttons.length, "Sort buttons").toBeGreaterThan(0);
  for (const button of buttons) {
    const sort = await button.evaluate((element) =>
      element.closest("th").getAttribute("aria-sort"),
    );
    expect(
      iconShape(await paintedIcon(page, button)),
      `"${await columnOf(button)}" icon`,
    ).toBe(shapeForSort[sort] ?? "two-way arrow");
  }
}

/**
 * The sortable story in all three sort states: the states table sorts its
 * aria-sort column ascending at load, and two clicks sort the types table's
 * Month column descending. The click leaves focus, and its ring, on the
 * button, so focus moves back off it.
 */
export async function sortEveryState(page) {
  const month = sortButtonFor(typesTable(page), "Month");
  await month.click();
  await month.click();
  await page.mouse.move(0, 0);
  await month.blur();
  expect(
    await month.evaluate((element) =>
      element.closest("th").getAttribute("aria-sort"),
    ),
    "Month aria-sort after two clicks",
  ).toBe("descending");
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

/** The color at the crop's top-left corner, outside the control. */
const cornerColor = (bytes) => pixelAt(PNG.sync.read(bytes), 0, 0);

/**
 * Scenario: with forced colors active (emulated, or an installed Windows
 * palette), Tab to the first scroll container and its first sort button,
 * then put the sortable story in all three sort states and compare every
 * sort icon. The rings come first because measuring the icons scrolls the
 * containers sideways.
 * Expected: focus paints a ring in a system color with at least 3:1 contrast
 * with the color around it, and every icon paints with at least 3:1 contrast
 * with the header behind it and keeps its up, down or two-way shape.
 */
export async function expectForcedColorsKeepSortCues(page) {
  await expectForcedColorsApplied(page);
  const controls = [
    scrollContainers(page).first(),
    sortButtons(tables(page).first()).first(),
  ];
  const before = await unfocusedImages(page, controls);
  for (const [index, part] of [
    "container Recently admitted US states (sortable table example)",
    "sort Name",
  ].entries()) {
    await page.keyboard.press("Tab");
    await expectFocusedPart(page, part);
    const after = await controlImage(page, controls[index]);
    const ring = paintedRingColor(before[index], after);
    expectPaintedFocus(before[index], after, ring);
    const background = cornerColor(before[index]);
    expect(
      contrast(ring, background),
      `Forced colors focus ring rgb(${ring.join(", ")}) on rgb(${background.join(", ")})`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
  }
  await sortEveryState(page);
  for (const table of await tables(page).all()) {
    for (const button of await sortButtons(table).all()) {
      const icon = await paintedIcon(page, button);
      expect(
        icon.ratio,
        `Forced colors "${await columnOf(button)}" icon rgb(${icon.color.join(", ")}) on rgb(${icon.background.join(", ")})`,
      ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    }
    await expectIconShapesMatchSort(page, table);
  }
}
