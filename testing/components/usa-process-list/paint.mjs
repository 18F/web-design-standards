import { expect } from "vitest";
import {
  contrast,
  expectEachTextContrast,
  expectTextContrast,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { capturePage, mostFrequent, pixelAt } from "#support/pixels.mjs";
import { stepCircles } from "#components/usa-process-list/fit.mjs";

/**
 * A pixel that contrasts this much with the circle's fill belongs to the
 * number's glyph, not to faint antialiasing at the fill's edges.
 */
const inkContrast = 2;
/**
 * A painted number covers well over this many CSS pixels of ink at any zoom:
 * the narrowest, a bold "1", covers 84.
 */
const minimumNumberInk = 15;

/** Step titles, descriptions and nested items: every element showing text. */
const stepText = ".usa-process-list :is(.usa-process-list__heading, p, li li)";

/**
 * Each step paints its number inside its circle: the square inscribed in the
 * circle's inner edge holds at least `minimumNumberInk` CSS pixels that
 * contrast `inkContrast`:1 with the color that fills most of it. `capture`
 * returns a full-page PNG and its scale, as `capturePage` does.
 */
export async function expectNumbersPainted(page, capture = capturePage) {
  const circles = await stepCircles(page);
  expect(circles.length, "Step count").toBe(3);
  const scroll = await page.evaluate(() => ({
    x: window.scrollX,
    y: window.scrollY,
  }));
  const { screenshot, pixelsPerCssPixel } = await capture(page);
  const problems = [];
  for (const { step, left, top, width, height, border } of circles) {
    const half = (Math.min(width, height) / 2 - border) / Math.SQRT2;
    const centerX = (left + width / 2 + scroll.x) * pixelsPerCssPixel;
    const centerY = (top + height / 2 + scroll.y) * pixelsPerCssPixel;
    const reach = half * pixelsPerCssPixel;
    const colors = [];
    for (
      let y = Math.max(0, Math.ceil(centerY - reach));
      y < Math.min(screenshot.height, Math.floor(centerY + reach));
      y += 1
    )
      for (
        let x = Math.max(0, Math.ceil(centerX - reach));
        x < Math.min(screenshot.width, Math.floor(centerX + reach));
        x += 1
      )
        colors.push(pixelAt(screenshot, x, y));
    if (!colors.length) {
      problems.push(`Step ${step} circle is outside the page`);
      continue;
    }
    const fill = mostFrequent(colors);
    const ink =
      colors.filter((color) => contrast(color, fill) >= inkContrast).length /
      pixelsPerCssPixel ** 2;
    if (ink < minimumNumberInk)
      problems.push(
        `Step ${step} number is not painted inside its circle: ${Math.round(ink)} CSS pixels of ink`,
      );
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/**
 * Each step's number has at least 4.5:1 contrast with its circle's fill and
 * is painted inside the circle. `state` joins the step in the contrast
 * message, and `capture` is passed to expectNumbersPainted.
 */
export async function expectNumbersReadable(
  page,
  { state, capture = capturePage } = {},
) {
  const items = page.locator(".usa-process-list > li");
  expect(await items.count(), "Step count").toBe(3);
  for (const [index, item] of (await items.all()).entries()) {
    const { foreground, fill } = await solidColors(item, "::before");
    await expectTextContrast(item, {
      state: `step ${index + 1} number${state ? `, ${state}` : ""}`,
      colors: { foreground, background: fill },
    });
  }
  await expectNumbersPainted(page, capture);
}

/**
 * There are `count` step titles, descriptions and nested items, and each has
 * at least 4.5:1 contrast with its background. `state` joins the message.
 */
export async function expectStepTextContrast(page, { count, state } = {}) {
  const targets = page.locator(stepText);
  expect(await targets.count(), "Step text element count").toBe(count);
  await expectEachTextContrast(targets, { state, minimumCount: count });
}

/**
 * Under forced colors, which the browser must apply, each step's number has
 * at least 4.5:1 contrast with its circle and is painted inside it, and the
 * `count` titles, descriptions and nested items have at least 4.5:1 contrast
 * with the page. `state` names the palette in contrast messages.
 */
export async function expectForcedColorsKeepStepsReadable(
  page,
  count,
  { state = "forced colors" } = {},
) {
  await expectForcedColorsApplied(page);
  await expectNumbersReadable(page, { state });
  await expectStepTextContrast(page, { count, state });
}
