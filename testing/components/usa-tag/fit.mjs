import { expect } from "vitest";
import { PNG } from "pngjs";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { capture, colorsMatch, pixelAt } from "#support/pixels.mjs";

/**
 * The one tag on the page and its text lie inside the viewport, its text is
 * painted, unclipped and inside its gray background, and the page does not
 * scroll horizontally.
 */
export async function expectTagFits(page) {
  await expectInsideViewport(page, { selector: ".usa-tag", count: 1 });
  await expectLabelsFit(page, { selector: ".usa-tag", noun: "Tag", count: 1 });
}

/**
 * The tag's line boxes, one per line it is laid out on, as viewport
 * rectangles in CSS pixels, and its background color. A tag is an inline
 * span, so each line it wraps onto adds a box with its own top edge, and each
 * box paints its own background.
 */
const tagLines = (page) =>
  page.locator(".usa-tag").evaluate((tag) => {
    const lines = [];
    for (const { left, top, right, bottom } of tag.getClientRects())
      if (!lines.some((line) => Math.round(line.top) === Math.round(top)))
        lines.push({ left, top, right, bottom });
    return { lines, background: getComputedStyle(tag).backgroundColor };
  });

/**
 * The long tag (`long=1`) fits, as `expectTagFits` describes, and wraps onto
 * at least two lines.
 */
export async function expectLongTagWraps(page) {
  await expectTagFits(page);
  const { lines } = await tagLines(page);
  expect(lines.length, "Long tag line count").toBeGreaterThan(1);
}

/**
 * Captures `clip` with `screenshot` while the style sheet `css` applies, then
 * removes it.
 */
async function captureWith(page, css, clip, screenshot) {
  const style = await page.addStyleTag({ content: css });
  try {
    return PNG.sync.read(await screenshot(page, clip));
  } finally {
    await style.evaluate((element) => element.remove());
  }
}

/**
 * The wrapped tag's lines leave the text of the lines above them uncovered.
 * CSS paints an inline element line by line, background then text, so a line
 * whose background reaches up over the line above hides that line's
 * descenders. The page around the tag is painted the tag's own gray, and the
 * tag is captured once as shipped and once with its background removed: the
 * text is drawn on the same gray both times, so the captures differ only
 * where a later line's background covers text. Each covered pixel is counted
 * against the line above the last line box that holds it. `screenshot` takes
 * the page and a viewport clip and returns a PNG with one image pixel per px:
 * pass zoomedCapture under Chromium tab zoom.
 */
export async function expectWrappedTextUncovered(
  page,
  { screenshot = capture } = {},
) {
  const { lines, background } = await tagLines(page);
  expect(lines.length, "Tag line count").toBeGreaterThan(1);
  const left = Math.floor(Math.min(...lines.map((line) => line.left)));
  const top = Math.floor(lines[0].top);
  const clip = {
    x: left,
    y: top,
    width: Math.ceil(Math.max(...lines.map((line) => line.right))) - left,
    height: Math.ceil(lines.at(-1).bottom) - top,
  };
  const surface = `html, body, body * { background-color: ${background} !important; }`;
  const shipped = await captureWith(page, surface, clip, screenshot);
  const bare = await captureWith(
    page,
    `${surface} .usa-tag { background-color: transparent !important; }`,
    clip,
    screenshot,
  );
  const fill = pixelAt(bare, 0, 0);
  const covered = lines.slice(1).map(() => 0);
  let ink = 0;
  for (let y = 0; y < bare.height; y += 1) {
    const middle = top + y + 0.5;
    const below = lines.findLastIndex(
      (line) => middle >= line.top && middle <= line.bottom,
    );
    for (let x = 0; x < bare.width; x += 1) {
      const color = pixelAt(bare, x, y);
      if (!colorsMatch(color, fill)) ink += 1;
      if (!colorsMatch(color, pixelAt(shipped, x, y)))
        covered[Math.max(below - 1, 0)] += 1;
    }
  }
  expect(ink, "Tag text pixels").toBeGreaterThan(0);
  expect(
    covered.reduce((total, count) => total + count, 0),
    `Tag text pixels covered by the next line's background, by line: ${covered.join(", ")}`,
  ).toBe(0);
}
