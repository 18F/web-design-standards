import { expect } from "vitest";
import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedIconList } =
  createZoomDriver({
    name: "icon-list",
    labelSelector: ".usa-icon-list__content",
  });

/**
 * Each item's icon height and the font sizes of its text and title, in CSS
 * pixels, with the device pixel ratio they are drawn at.
 */
export const itemSizes = (page) =>
  page.locator(".usa-icon-list__item").evaluateAll((items) => ({
    ratio: window.devicePixelRatio,
    items: items.map((item) => {
      const font = (selector) => {
        const element = item.querySelector(selector);
        return element
          ? Number.parseFloat(getComputedStyle(element).fontSize)
          : null;
      };
      return {
        icon: item.querySelector(".usa-icon").getBoundingClientRect().height,
        text:
          font(".usa-icon-list__content > p") ??
          font(".usa-icon-list__content"),
        title: font(".usa-icon-list__title"),
      };
    }),
  }));

/**
 * Every icon, text and title in `zoomed` is drawn at least `factor` times its
 * size in `baseline`, both from `itemSizes`, so icons and text grow together.
 * Half a pixel absorbs rounding.
 */
export function expectSizesGrow(baseline, zoomed, factor) {
  expect(zoomed.items.length, "Zoomed item count").toBe(baseline.items.length);
  const drawn = (size, { ratio }) => (size * ratio) / baseline.ratio;
  for (const [index, base] of baseline.items.entries())
    for (const part of ["icon", "text", "title"]) {
      if (base[part] === null) continue;
      expect(
        drawn(zoomed.items[index][part], zoomed),
        `Item ${index + 1} ${part} size drawn at ${factor * 100}%`,
      ).toBeGreaterThanOrEqual(base[part] * factor - 0.5);
    }
}
