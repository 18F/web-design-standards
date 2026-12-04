import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";

/**
 * There are `count` items, each item's text is painted, unclipped and inside
 * the viewport, items do not overlap and the page does not need horizontal
 * scrolling.
 */
export async function expectItemsFit(page, count) {
  await expectInsideViewport(page, {
    selector: ".usa-icon-list__item",
    count,
  });
  await expectLabelsFit(page, {
    selector: ".usa-icon-list__item",
    noun: "Icon list",
    count,
  });
}

/**
 * Each of the three items shows every line of its title's text above the
 * first line of its paragraph's text. Text line boxes, unlike element boxes,
 * show a title whose text spills out of its own box onto the paragraph.
 */
export async function expectTitlesClearOfParagraphs(page) {
  const items = await page
    .locator(".usa-icon-list__content")
    .evaluateAll((contents) =>
      contents.map((content) => {
        const [title, paragraph] = [".usa-icon-list__title", "p"].map(
          (selector) => {
            const walker = document.createTreeWalker(
              content.querySelector(selector),
              window.NodeFilter.SHOW_TEXT,
            );
            const lines = [];
            while (walker.nextNode()) {
              const range = document.createRange();
              range.selectNodeContents(walker.currentNode);
              lines.push(
                ...[...range.getClientRects()].filter((rect) => rect.width > 0),
              );
            }
            return {
              lines: lines.length,
              top: Math.min(...lines.map((line) => line.top)),
              bottom: Math.max(...lines.map((line) => line.bottom)),
            };
          },
        );
        return {
          text: content.textContent.replace(/\s+/g, " ").trim().slice(0, 40),
          title,
          paragraph,
        };
      }),
    );
  expect(items.length, "Item count").toBe(3);
  const problems = [];
  for (const [index, { text, title, paragraph }] of items.entries()) {
    const item = `Item ${index + 1} (${text})`;
    if (!title.lines || !paragraph.lines)
      problems.push(`${item} must show both its title and its paragraph`);
    else if (title.bottom > paragraph.top + 1)
      problems.push(
        `${item} title text must end above its paragraph text: title ends at ${Math.round(title.bottom)}px, paragraph starts at ${Math.round(paragraph.top)}px`,
      );
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/**
 * Each of the `count` items shows its icon inside the viewport, left of every
 * line of its text and centered on its first line: the icon's vertical middle
 * lies within that line's box.
 */
export async function expectIconsBesideText(page, count) {
  const items = await page
    .locator(".usa-icon-list__item")
    .evaluateAll((elements) =>
      elements.map((item) => {
        const icon = item
          .querySelector(".usa-icon-list__icon .usa-icon")
          .getBoundingClientRect();
        const content = item.querySelector(".usa-icon-list__content");
        const walker = document.createTreeWalker(
          content,
          window.NodeFilter.SHOW_TEXT,
        );
        const lines = [];
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          lines.push(
            ...[...range.getClientRects()]
              .filter((rect) => rect.width > 0)
              .map((rect) => rect.toJSON()),
          );
        }
        return {
          text: content.textContent.replace(/\s+/g, " ").trim().slice(0, 40),
          icon: icon.toJSON(),
          lines,
          viewportWidth: document.documentElement.clientWidth,
        };
      }),
    );
  expect(items.length, "Item count").toBe(count);
  const problems = [];
  for (const [index, { text, icon, lines, viewportWidth }] of items.entries()) {
    const item = `Item ${index + 1} (${text})`;
    if (!lines.length) {
      problems.push(`${item} shows no text`);
      continue;
    }
    if (icon.width <= 0 || icon.height <= 0)
      problems.push(`${item} icon is not shown`);
    if (icon.left < -1 || icon.right > viewportWidth + 1)
      problems.push(`${item} icon is outside the viewport`);
    const textLeft = Math.min(...lines.map((line) => line.left));
    if (icon.right > textLeft + 1)
      problems.push(
        `${item} icon must sit left of its text: icon ends at ${Math.round(icon.right)}px, text starts at ${Math.round(textLeft)}px`,
      );
    const middle = (icon.top + icon.bottom) / 2;
    const [first] = lines;
    if (middle < first.top || middle > first.bottom)
      problems.push(
        `${item} icon must be centered on the first line: icon middle at ${Math.round(middle)}px, line from ${Math.round(first.top)} to ${Math.round(first.bottom)}px`,
      );
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}
