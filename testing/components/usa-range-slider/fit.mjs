import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { sliderId } from "#components/usa-range-slider/slider.mjs";

/**
 * Scrolls the painted value into view and measures its text: every fragment
 * must stay clear of any
 * ancestor that clips overflow, of the slider with its painted focus ring and
 * of the label and hint, and a hit test at its center must land on the painted
 * value. USWDS sizes the painted value's box at 5% of the row, which its text
 * outgrows into the page gutter, so the box itself is not a limit.
 */
async function expectReadoutVisible(page) {
  const problems = await page.evaluate((id) => {
    const readout = document.querySelector(".usa-range__value");
    if (!readout) return ["The painted value is missing"];
    // A hit test only reaches points inside the viewport.
    readout.scrollIntoView({ block: "center", inline: "nearest" });
    const slider = document.getElementById(id);
    const sliderStyle = getComputedStyle(slider);
    const ring =
      sliderStyle.outlineStyle === "none"
        ? 0
        : parseFloat(sliderStyle.outlineWidth) +
          parseFloat(sliderStyle.outlineOffset);
    const sliderBox = slider.getBoundingClientRect();
    const neighbors = [
      {
        name: "the slider and its focus ring",
        left: sliderBox.left - ring,
        right: sliderBox.right + ring,
        top: sliderBox.top - ring,
        bottom: sliderBox.bottom + ring,
      },
      ...[".usa-label", ".usa-hint"].map((selector) => {
        const box = document.querySelector(selector).getBoundingClientRect();
        return {
          name: `the ${selector.slice(5)}`,
          left: box.left,
          right: box.right,
          top: box.top,
          bottom: box.bottom,
        };
      }),
    ];
    const overlaps = (a, b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0;
    const px = (value) => `${Math.round(value * 10) / 10}px`;
    const range = document.createRange();
    range.selectNodeContents(readout);
    const text = readout.textContent.trim();
    const fragments = [...range.getClientRects()];
    if (!fragments.length) return [`The painted value ${text} is hidden`];
    const found = [];
    for (const rect of fragments) {
      for (const neighbor of neighbors) {
        if (overlaps(rect, neighbor))
          found.push(
            `The painted value ${text} (${px(rect.left)} to ${px(rect.right)}) overlaps ${neighbor.name} (${px(neighbor.left)} to ${px(neighbor.right)})`,
          );
      }
      for (
        let ancestor = readout.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        const style = getComputedStyle(ancestor);
        const box = ancestor.getBoundingClientRect();
        if (
          ["hidden", "clip"].includes(style.overflowX) &&
          (rect.left < box.left - 1 || rect.right > box.right + 1)
        )
          found.push(
            `The painted value ${text} (${px(rect.left)} to ${px(rect.right)}) is clipped by ${ancestor.tagName} (${px(box.left)} to ${px(box.right)})`,
          );
      }
      const hit = document.elementFromPoint(
        (rect.left + rect.right) / 2,
        (rect.top + rect.bottom) / 2,
      );
      if (!readout.contains(hit))
        found.push(
          `The painted value ${text} is covered by ${hit?.tagName ?? "nothing"} at its center`,
        );
    }
    return found;
  }, sliderId);
  expect(problems, problems.join("\n")).toEqual([]);
}

/**
 * The label and hint are visible, uncut, inside their own boxes and not
 * overlapping, the painted value is fully visible and unobscured, all three
 * texts and the slider are inside the viewport, and the page never scrolls
 * horizontally.
 */
export async function expectTextAndSliderFit(page) {
  await expectInsideViewport(page, {
    selector: `.usa-label, .usa-hint, .usa-range__value, #${sliderId}`,
    count: 4,
  });
  await expectLabelsFit(page, {
    selector: ".usa-label, .usa-hint",
    noun: "Range slider",
    count: 2,
  });
  await expectReadoutVisible(page);
}
