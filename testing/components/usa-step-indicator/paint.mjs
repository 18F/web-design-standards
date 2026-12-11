// Segment bar, counter circle and completed status paint, shared by the
// browser and Windows high contrast tests.
import { expect } from "vitest";
import { PNG } from "pngjs";
import {
  contrast,
  expectPaintContrast,
  nonTextContrastMinimum,
} from "#support/color.mjs";
import {
  capture,
  colorsMatch,
  mostFrequent,
  pixelAt,
} from "#support/pixels.mjs";
import {
  examples,
  isWide,
  segments,
} from "#components/usa-step-indicator/steps.mjs";

const segmentAt = (index) => `${segments}:nth-child(${index + 1})`;

/**
 * CSS that hides one segment's bar, so a neighbor's bar in the screenshot
 * margin does not count.
 */
const hideBar = (index) =>
  `${segmentAt(index)}::after { display: none !important; }`;

/**
 * CSS that hides every segment bar. A not completed circle is a white fill
 * and a gray ring laid over a gray bar, so with the bar shown its changed
 * pixels mix white over gray and gray over white, and the most frequent of
 * each can both be white. Without the bars, the circle is measured against
 * the page alone.
 */
const hideBars = `${segments}::after { display: none !important; }`;

/**
 * CSS that removes one counter's circle fill and rings but keeps its number,
 * so only the circle is measured.
 */
const hideCircle = (index) =>
  `${segmentAt(index)}::before { background: transparent !important; box-shadow: none !important; }`;

/**
 * Each segment's status, from its modifier class, and whether its bar
 * (::after) and its numbered counter (::before) are rendered.
 */
const segmentPaint = (page) =>
  page.locator(segments).evaluateAll((items) =>
    items.map((item) => {
      const bar = getComputedStyle(item, "::after");
      const counter = getComputedStyle(item, "::before");
      return {
        status: item.classList.contains("usa-step-indicator__segment--complete")
          ? "complete"
          : item.classList.contains("usa-step-indicator__segment--current")
            ? "current"
            : "incomplete",
        bar: bar.display !== "none",
        counter:
          counter.display !== "none" && counter.content.startsWith("counter("),
      };
    }),
  );

/**
 * Asserts that every segment shows its bar, except the last one of a
 * counters story that is not centered, which the counter replaces at the
 * tablet width and up, and that each shown bar paints at least 20 pixels
 * contrasting at least 3:1 with what shows behind it.
 */
export async function expectEachBarPainted(page, variant) {
  const { steps, counters, centered } = examples[variant];
  const paint = await segmentPaint(page);
  const lastBarReplaced = counters && !centered && (await isWide(page));
  expect(
    paint.map(({ bar }) => bar),
    "Segments showing a bar",
  ).toEqual(
    steps.map((_, index) => !lastBarReplaced || index < steps.length - 1),
  );
  for (const [index, { status, bar }] of paint.entries())
    if (bar)
      await expectPaintContrast(
        page,
        page.locator(segments).nth(index),
        hideBar(index),
        `Step ${index + 1} (${status}) bar`,
      );
}

/**
 * Asserts that every segment of a counters story shows its numbered counter
 * and that, with the bars hidden, each counter's circle (its fill and ring)
 * paints at least 20 pixels contrasting at least 3:1 with the page behind
 * it.
 */
export async function expectEachCirclePainted(page, variant) {
  const { steps } = examples[variant];
  const paint = await segmentPaint(page);
  expect(
    paint.map(({ counter }) => counter),
    "Segments showing a counter",
  ).toEqual(steps.map(() => true));
  const bars = await page.addStyleTag({ content: hideBars });
  try {
    for (const [index, { status }] of paint.entries())
      await expectPaintContrast(
        page,
        page.locator(segments).nth(index),
        hideCircle(index),
        `Step ${index + 1} (${status}) counter circle`,
      );
  } finally {
    await bars.evaluate((element) => element.remove());
  }
}

const completeClass = "usa-step-indicator__segment--complete";

/** Room around a segment's box for an outline or ring drawn outside it. */
const margin = 12;

/**
 * Screenshots the first completed segment with and without its completed
 * modifier class, which turns it into a step not completed, and returns the
 * pixels the completed status paints and what shows without it, whatever
 * technique paints the status.
 */
async function completedStatusPaint(page) {
  const segment = await page
    .locator(`${segments}.${completeClass}`)
    .first()
    .elementHandle();
  const box = await segment.boundingBox();
  expect(box, "A completed segment must be rendered").not.toBeNull();
  const clip = {
    x: Math.max(0, Math.floor(box.x - margin)),
    y: Math.max(0, Math.floor(box.y - margin)),
    width: Math.ceil(box.width + margin * 2),
    height: Math.ceil(box.height + margin * 2),
  };
  const completed = PNG.sync.read(await capture(page, clip));
  await segment.evaluate(
    (item, name) => item.classList.remove(name),
    completeClass,
  );
  let pending;
  try {
    pending = PNG.sync.read(await capture(page, clip));
  } finally {
    await segment.evaluate(
      (item, name) => item.classList.add(name),
      completeClass,
    );
  }
  const painted = [];
  const behind = [];
  for (let y = 0; y < completed.height; y += 1)
    for (let x = 0; x < completed.width; x += 1) {
      const withStatus = pixelAt(completed, x, y);
      const withoutStatus = pixelAt(pending, x, y);
      if (!colorsMatch(withStatus, withoutStatus)) {
        painted.push(withStatus);
        behind.push(withoutStatus);
      }
    }
  return {
    count: painted.length,
    painted: painted.length ? mostFrequent(painted) : undefined,
    behind: behind.length ? mostFrequent(behind) : undefined,
  };
}

/**
 * Asserts that a completed step looks different from a step not completed:
 * taking the completed status off the first completed segment changes at
 * least 20 pixels, and their most frequent color contrasts at least 3:1 with
 * what shows without the status, so a 3:1 lightness difference and an
 * outline both pass.
 */
export async function expectCompletedPaintedApart(page) {
  const paint = await completedStatusPaint(page);
  expect(
    paint.count,
    "The completed step's status must be painted",
  ).toBeGreaterThanOrEqual(20);
  expect(
    contrast(paint.painted, paint.behind),
    `Completed step status contrast: rgb(${paint.painted.join(",")}) against rgb(${paint.behind.join(",")})`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}
