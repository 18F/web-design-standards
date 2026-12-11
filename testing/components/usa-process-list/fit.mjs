import { expect } from "vitest";
import { expectInsideViewport, expectBlockTextFits } from "#support/layout.mjs";

/**
 * The parts of every step whose text must stay apart: its title, its
 * description and each item of a nested list.
 */
const stepParts =
  ".usa-process-list > li > :not(ul, ol), .usa-process-list > li > :is(ul, ol) > li";

/**
 * Every step's text, nested items included, stays inside the viewport; each
 * step's text is painted, unclipped and inside its step's width; no line of
 * text overlaps a line of another step or of another part of its own step
 * (its title, description or a nested item); and the page does not scroll
 * horizontally. A title's glyphs may extend past its tight line box, above or
 * below its step, and lines of the same part are not compared, since a tight
 * line height packs them that close by design.
 */
export async function expectStepsFit(page) {
  await expectInsideViewport(page, { selector: ".usa-process-list li" });
  await expectBlockTextFits(page, {
    selector: ".usa-process-list > li",
    count: 3,
    noun: "Process list",
  });
  const parts = await page.locator(stepParts).count();
  expect(parts, "Step part count").toBeGreaterThanOrEqual(3);
  await expectBlockTextFits(page, {
    selector: stepParts,
    count: parts,
    noun: "Process list",
  });
}

/** Makes every step title long enough to wrap onto several lines at 320px. */
export async function lengthenTitles(page) {
  await page.locator(".usa-process-list__heading").evaluateAll((titles) => {
    for (const title of titles)
      title.textContent = `${title.textContent.trim()} that continues with enough words to wrap across several lines on a narrow screen`;
  });
}

/**
 * Each step's number circle, the item's absolutely positioned `::before`, in
 * viewport coordinates: its border box (`left`, `top`, `width`, `height`),
 * its border width and `painted`, the border box grown by the box-shadow ring
 * around it. A pseudo-element has no DOM geometry, so the box is its
 * containing block's padding box (the nearest positioned ancestor, the list)
 * moved by the circle's resolved offsets and margins, which every browser
 * resolves to used values.
 */
export function stepCircles(page) {
  return page.locator(".usa-process-list > li").evaluateAll((items) =>
    items.map((item, index) => {
      const style = getComputedStyle(item, "::before");
      const length = (value) => Number.parseFloat(value) || 0;
      const block = item.offsetParent;
      const blockBox = block.getBoundingClientRect();
      const contentBox = style.boxSizing === "content-box";
      const extent = (start, end) =>
        contentBox
          ? length(style[`padding${start}`]) +
            length(style[`padding${end}`]) +
            length(style[`border${start}Width`]) +
            length(style[`border${end}Width`])
          : 0;
      const left =
        blockBox.left +
        block.clientLeft +
        length(style.left) +
        length(style.marginLeft);
      const top =
        blockBox.top +
        block.clientTop +
        length(style.top) +
        length(style.marginTop);
      const width = length(style.width) + extent("Left", "Right");
      const height = length(style.height) + extent("Top", "Bottom");
      // Each outer shadow is offset by x and y and grows by its blur and
      // spread, so the ring paints this far past each edge.
      const ring = { left: 0, right: 0, top: 0, bottom: 0 };
      const shadows =
        style.boxShadow === "none"
          ? []
          : style.boxShadow.split(/,(?![^(]*\))/u);
      for (const shadow of shadows) {
        if (/\binset\b/u.test(shadow)) continue;
        const [x = 0, y = 0, blur = 0, spread = 0] = (
          shadow.replace(/[a-z]+\([^)]*\)/gu, "").match(/-?[\d.]+px/gu) ?? []
        ).map(Number.parseFloat);
        ring.left = Math.max(ring.left, blur + spread - x);
        ring.right = Math.max(ring.right, blur + spread + x);
        ring.top = Math.max(ring.top, blur + spread - y);
        ring.bottom = Math.max(ring.bottom, blur + spread + y);
      }
      return {
        step: index + 1,
        left,
        top,
        width,
        height,
        border: length(style.borderTopWidth),
        painted: {
          left: left - ring.left,
          top: top - ring.top,
          right: left + width + ring.right,
          bottom: top + height + ring.bottom,
        },
      };
    }),
  );
}

/**
 * Every number circle lies inside the viewport, is not cut off by the list or
 * any ancestor that clips its overflow, and paints, ring included, clear of
 * every line of text in the list. The circle is judged by its bounding box.
 */
export async function expectCirclesClearOfText(page) {
  const circles = await stepCircles(page);
  expect(circles.length, "Step count").toBe(3);
  const problems = await page
    .locator(".usa-process-list")
    .evaluate((list, measured) => {
      const found = [];
      const viewportWidth = document.documentElement.clientWidth;
      const lines = [];
      const walker = document.createTreeWalker(
        list,
        window.NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.textContent;
        if (!value.trim()) continue;
        const range = document.createRange();
        range.setStart(node, value.length - value.trimStart().length);
        range.setEnd(node, value.trimEnd().length);
        for (const rect of range.getClientRects())
          lines.push({ text: value.trim().slice(0, 40), rect });
      }
      const clippers = [];
      for (
        let ancestor = list;
        ancestor && ancestor !== document.body;
        ancestor = ancestor.parentElement
      ) {
        const style = getComputedStyle(ancestor);
        if (style.overflowX === "visible" && style.overflowY === "visible")
          continue;
        const box = ancestor.getBoundingClientRect();
        clippers.push({
          name: ancestor.tagName,
          left: box.left + ancestor.clientLeft,
          top: box.top + ancestor.clientTop,
          right: box.left + ancestor.clientLeft + ancestor.clientWidth,
          bottom: box.top + ancestor.clientTop + ancestor.clientHeight,
        });
      }
      for (const { step, left, top, width, height, painted } of measured) {
        const right = left + width;
        const bottom = top + height;
        const edge =
          (left < -1 && "starts") || (right > viewportWidth + 1 && "ends");
        if (edge)
          found.push(
            `Step ${step} circle ${edge} outside the viewport: it spans ${Math.round(left)} to ${Math.round(right)}px of ${viewportWidth}px`,
          );
        for (const clipper of clippers)
          if (
            left < clipper.left - 1 ||
            right > clipper.right + 1 ||
            top < clipper.top - 1 ||
            bottom > clipper.bottom + 1
          )
            found.push(`Step ${step} circle is cut off by ${clipper.name}`);
        for (const { text, rect } of lines)
          if (
            Math.min(painted.right, rect.right) -
              Math.max(painted.left, rect.left) >
              1 &&
            Math.min(painted.bottom, rect.bottom) -
              Math.max(painted.top, rect.top) >
              1
          )
            found.push(`Step ${step} circle overlaps text: ${text}`);
      }
      return found;
    }, circles);
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}
