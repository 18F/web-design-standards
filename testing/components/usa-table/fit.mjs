import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { normalizeSpace } from "#support/text.mjs";

const captionAndCells = "#table-example :is(caption, th, td)";
const stackedText = "#table-example :is(caption, tbody th, tbody td)";

/**
 * The caption, every header and every cell are painted, unclipped, clear of
 * each other and inside the viewport, with no horizontal scrolling. The
 * viewport check runs last, since text that overflows its cell also leaves
 * the viewport and the label check names that cause more precisely.
 */
export async function expectTableFits(page, count) {
  await expectLabelsFit(page, {
    selector: captionAndCells,
    noun: "Table",
    count,
  });
  await expectInsideViewport(page, { selector: captionAndCells, count });
}

/**
 * The stacked table shows one column: the caption, then every body cell below
 * the one before it at the table's full width, each painted, unclipped and
 * inside the viewport, and `labels` cells show their column name as a
 * generated label. The stacking runs first, since a table that keeps its
 * columns also pushes text off the page and the stacking check names that
 * cause more precisely.
 */
export async function expectStackedTableFits(page, { cells, labels }) {
  const bodyCells = page.locator("#table-example tbody :is(th, td)");
  expect(await bodyCells.count(), "Stacked body cells").toBe(cells);
  const layout = await bodyCells.evaluateAll((elements) => {
    const table = elements[0].closest("table").getBoundingClientRect();
    const problems = [];
    let shown = 0;
    let previousBottom = -Infinity;
    for (const [index, cell] of elements.entries()) {
      const box = cell.getBoundingClientRect();
      const name = `Cell ${index + 1}`;
      if (
        Math.abs(box.left - table.left) > 1 ||
        Math.abs(box.right - table.right) > 1
      )
        problems.push(
          `${name} spans ${Math.round(box.left)} to ${Math.round(box.right)}px, not the table's ${Math.round(table.left)} to ${Math.round(table.right)}px`,
        );
      if (box.top < previousBottom - 1)
        problems.push(`${name} starts above the bottom of the cell before it`);
      previousBottom = box.bottom;
      const label = getComputedStyle(cell, "::before");
      if (label.display !== "none" && label.content !== "none") shown += 1;
    }
    return { shown, problems };
  });
  expect(layout.problems, `Problems: ${layout.problems.join("; ")}`).toEqual(
    [],
  );
  expect(layout.shown, "Cells showing a column label").toBe(labels);
  await expectLabelsFit(page, {
    selector: stackedText,
    noun: "Table",
    count: cells + 1,
  });
  await expectInsideViewport(page, {
    selector: stackedText,
    count: cells + 1,
  });
}

/** Viewport rectangles of every line of a header's own text. */
const headerTextRects = (header) =>
  header.evaluate((element) => {
    const rects = [];
    const range = document.createRange();
    for (const node of element.childNodes) {
      if (node.nodeType !== window.Node.TEXT_NODE || !node.textContent.trim())
        continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects())
        if (rect.width > 0 && rect.height > 0)
          rects.push({
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
          });
    }
    return rects;
  });

const overlaps = (first, second) =>
  Math.min(first.right, second.right) - Math.max(first.left, second.left) > 0 &&
  Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 0;

/**
 * No line of any sortable header's text overlaps the header's sort button,
 * wherever its table is scrolled.
 */
export async function expectHeaderTextClearOfButtons(page) {
  const headers = await page.locator("#table-example th[data-sortable]").all();
  expect(headers, "Sortable headers").toHaveLength(21);
  for (const header of headers) {
    const name = normalizeSpace(await header.textContent());
    const button = await header
      .locator(".usa-table__header__button")
      .boundingBox();
    expect(button, `Header "${name}" sort button bounds`).not.toBeNull();
    const buttonRect = {
      left: button.x,
      right: button.x + button.width,
      top: button.y,
      bottom: button.y + button.height,
    };
    const rects = await headerTextRects(header);
    expect(rects.length, `Header "${name}" text lines`).toBeGreaterThan(0);
    for (const rect of rects)
      expect(
        overlaps(rect, buttonRect),
        `Header "${name}" text ${JSON.stringify(rect)} must not overlap its sort button ${JSON.stringify(buttonRect)}`,
      ).toBe(false);
  }
}

/**
 * With every table scrolled to its start, the captions and sortable header
 * text are painted, unclipped and clear of each other with no horizontal page
 * scrolling, and no header text overlaps its sort button.
 */
export async function expectSortableHeadersFit(page) {
  await expectLabelsFit(page, {
    selector: "#table-example :is(caption, th[data-sortable])",
    noun: "Table",
    count: 24,
  });
  await expectHeaderTextClearOfButtons(page);
}

/**
 * Each of `count` scroll containers lies inside the viewport while its table
 * is wider than it, the page does not scroll horizontally, and scrolling a
 * container to its end brings the table's last column inside the container.
 */
export async function expectTablesScrollInsideContainers(page, count) {
  const result = await page
    .locator("#table-example .usa-table-container--scrollable")
    .evaluateAll((containers) => {
      const viewport = document.documentElement.clientWidth;
      const problems = [];
      for (const [index, container] of containers.entries()) {
        const name = `Scroll container ${index + 1}`;
        const box = container.getBoundingClientRect();
        if (box.left < -1 || box.right > viewport + 1)
          problems.push(
            `${name} spans ${Math.round(box.left)} to ${Math.round(box.right)}px of ${viewport}px`,
          );
        if (container.scrollWidth <= container.clientWidth)
          problems.push(`${name} table must be wider than its container`);
        container.scrollLeft = container.scrollWidth;
        const last = container
          .querySelector("thead tr > :last-child")
          .getBoundingClientRect();
        const inner = container.getBoundingClientRect();
        if (last.right > inner.right + 1 || last.left < inner.left - 1)
          problems.push(
            `${name} last column spans ${Math.round(last.left)} to ${Math.round(last.right)}px outside the container's ${Math.round(inner.left)} to ${Math.round(inner.right)}px`,
          );
        container.scrollLeft = 0;
      }
      return {
        count: containers.length,
        problems,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: viewport,
      };
    });
  expect(result.count, "Scroll containers").toBe(count);
  expect(result.problems, `Problems: ${result.problems.join("; ")}`).toEqual(
    [],
  );
  expect(
    result.scrollWidth,
    "The page must not require horizontal scrolling",
  ).toBeLessThanOrEqual(result.clientWidth);
}
