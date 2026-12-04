import { expect } from "vitest";
import { fontsSettled, nextFrames } from "./isolation.mjs";
import { capturePage } from "./pixels.mjs";

// The 320 CSS pixel wide viewport reflow is tested at: 400% zoom of a 1280px
// window.
export const narrowViewport = { width: 320, height: 800 };

// A phone-sized viewport short enough that Tab must scroll each control of a
// consumer sticky header example (`layout: "sticky"`) into view below the
// header.
export const stickyViewport = { width: 390, height: 650 };

// A user style sheet with the WCAG 1.4.12 text spacing metrics, applied to
// `scope` and everything inside it.
export const textSpacingCss = (scope = "main") =>
  `${scope}, ${scope} * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } ${scope} p { margin-bottom: 2em !important; }`;

// Every label is painted, uncovered and unclipped, labels do not overlap, and
// the page does not need horizontal scrolling. `noun` names the component in
// the scrolling failure message.
export async function expectLabelsFit(page, { selector, noun, count = 4 }) {
  const measurements = await page.locator(selector).evaluateAll((labels) => {
    const problems = [];
    let textFragments = 0;
    const rects = labels.map((label) => label.getBoundingClientRect());
    for (const [index, label] of labels.entries()) {
      const bounds = rects[index];
      if (bounds.width <= 0 || bounds.height <= 0)
        problems.push(`Label ${index + 1} is hidden`);
      const walker = document.createTreeWalker(
        label,
        window.NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.textContent;
        if (!value.trim()) continue;
        // An inline SVG's title and desc name the graphic and are never
        // painted, so they have no box to fit.
        if (node.parentElement.closest("svg title, svg desc")) continue;
        // A Range keeps its geometry for visibility:hidden, opacity:0 and
        // transparent text. Check the paint conditions before using its box.
        for (
          let ancestor = node.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = getComputedStyle(ancestor);
          if (style.visibility !== "visible" || Number(style.opacity) < 0.01) {
            problems.push(`Text is hidden: ${value.trim()}`);
            break;
          }
        }
        const textStyle = getComputedStyle(node.parentElement);
        const color = textStyle.color.match(/^rgba?\(([^)]+)\)$/);
        if (!color) {
          problems.push(`Text has an unresolved color: ${value.trim()}`);
        } else {
          const channels = color[1].split(/[, /]+/).map(Number);
          if ((channels[3] ?? 1) < 0.01)
            problems.push(`Text is transparent: ${value.trim()}`);
        }
        const range = document.createRange();
        range.setStart(node, value.length - value.trimStart().length);
        range.setEnd(node, value.trimEnd().length);
        const textRects = [...range.getClientRects()];
        if (!textRects.length) problems.push(`Text is hidden: ${value.trim()}`);
        for (const rect of textRects) {
          textFragments += 1;
          if (
            rect.left < bounds.left - 1 ||
            rect.right > bounds.right + 1 ||
            rect.top < bounds.top - 1 ||
            rect.bottom > bounds.bottom + 1
          ) {
            problems.push(
              `Text extends outside label ${index + 1}: ${value.trim()}`,
            );
          }
          for (
            let ancestor = node.parentElement;
            ancestor;
            ancestor = ancestor.parentElement
          ) {
            const style = getComputedStyle(ancestor);
            const box = ancestor.getBoundingClientRect();
            const clipsX = ["hidden", "clip"].includes(style.overflowX);
            const clipsY = ["hidden", "clip"].includes(style.overflowY);
            if (
              (clipsX &&
                (rect.left < box.left - 1 || rect.right > box.right + 1)) ||
              (clipsY &&
                (rect.top < box.top - 1 || rect.bottom > box.bottom + 1))
            ) {
              problems.push(
                `Text is clipped by ${ancestor.tagName}: ${value.trim()}`,
              );
            }
            // Overflow above a fixed box, such as a scroll-locked body under
            // a dialog, does not clip it.
            if (style.position === "fixed") break;
          }
        }
      }
      for (let next = index + 1; next < rects.length; next += 1) {
        const other = rects[next];
        if (
          Math.min(bounds.right, other.right) -
            Math.max(bounds.left, other.left) >
            1 &&
          Math.min(bounds.bottom, other.bottom) -
            Math.max(bounds.top, other.top) >
            1
        ) {
          problems.push(`Labels ${index + 1} and ${next + 1} overlap`);
        }
      }
    }
    return {
      labelCount: labels.length,
      textFragments,
      problems,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  expect(measurements.labelCount).toBe(count);
  expect(measurements.textFragments).toBeGreaterThanOrEqual(count);
  expect(measurements.problems, measurements.problems.join("\n")).toEqual([]);
  expect(
    measurements.scrollWidth,
    `${noun} content must not require horizontal scrolling`,
  ).toBeLessThanOrEqual(measurements.clientWidth);
}

// A line-height below the font's content height makes each text range taller
// than its line, so expectLabelsFit reports the text outside its label although
// it sits on the label's own lines: the USWDS header's desktop secondary links
// set 13.4px lines for 14.88px text. These labels are checked line by line
// instead: each text run is centered on one of the label's lines and no wider
// than the label, the label is as tall as the lines its text fills, the label
// is neither covered nor clipped, and no two labels overlap. There are `count`
// labels matching `selector`. `tallLines` accepts a label taller than its
// lines, for labels whose inline icon makes a line taller than its
// line-height. `overlay` selects an element laid over the labels by design,
// such as a transparent button drawn across the text that shows its action,
// so a hit on it does not count as covering a label. A label in an open shadow
// root is hit-tested in that root, and checked for clipping by its ancestors
// on both sides of it.
export async function expectTightLabelsFit(
  page,
  { selector, count, overlay, tallLines = false },
) {
  const options = { overlay, tallLines };
  const result = await page.locator(selector).evaluateAll((labels, rules) => {
    const problems = [];
    const boxes = labels.map((label) => label.getBoundingClientRect());
    for (const [index, label] of labels.entries()) {
      const box = boxes[index];
      const name = label.textContent.trim();
      const lineHeight = Number.parseFloat(getComputedStyle(label).lineHeight);
      const range = document.createRange();
      range.selectNodeContents(label);
      // WebKit returns one rect per word when word spacing is set, so rects
      // are grouped into lines by the label line their middle falls on.
      const rects = [...range.getClientRects()];
      const lines = new Set();
      if (!rects.length || box.width <= 0 || box.height <= 0)
        problems.push(`${name} is hidden`);
      for (const [run, rect] of rects.entries()) {
        const rectMiddle = (rect.top + rect.bottom) / 2;
        const line = Math.floor((rectMiddle - box.top) / lineHeight);
        const lineMiddle = box.top + lineHeight * (line + 0.5);
        lines.add(line);
        if (Math.abs(rectMiddle - lineMiddle) > 1)
          problems.push(`${name} text run ${run + 1} is off the label's lines`);
        if (rect.left < box.left - 1 || rect.right > box.right + 1)
          problems.push(
            `${name} text run ${run + 1} runs wider than the label`,
          );
      }
      const linesHeight = lines.size * lineHeight;
      if (
        rules.tallLines
          ? box.height < linesHeight - 1
          : Math.abs(box.height - linesHeight) > 1
      )
        problems.push(
          `${name} is ${box.height}px tall for ${lines.size} lines of ${lineHeight}px`,
        );
      const hit = label
        .getRootNode()
        .elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (
        !label.contains(hit) &&
        !(rules.overlay && hit?.closest(rules.overlay))
      )
        problems.push(`${name} is covered`);
      for (
        let ancestor = label.parentElement;
        ancestor;
        ancestor = ancestor.parentElement ?? ancestor.parentNode.host
      ) {
        const style = getComputedStyle(ancestor);
        const edges = ancestor.getBoundingClientRect();
        if (
          (["hidden", "clip"].includes(style.overflowX) &&
            (box.left < edges.left - 1 || box.right > edges.right + 1)) ||
          (["hidden", "clip"].includes(style.overflowY) &&
            (box.top < edges.top - 1 || box.bottom > edges.bottom + 1))
        )
          problems.push(`${name} is clipped by ${ancestor.tagName}`);
      }
      for (let next = index + 1; next < boxes.length; next += 1) {
        const other = boxes[next];
        if (
          Math.min(box.right, other.right) - Math.max(box.left, other.left) >
            1 &&
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
        )
          problems.push(`Labels ${index + 1} and ${next + 1} overlap`);
      }
    }
    return { count: labels.length, problems };
  }, options);
  expect(result.count).toBe(count);
  expect(result.problems, result.problems.join("\n")).toEqual([]);
}

// Every text block matching `selector` (there are `count`) is painted; its
// text is visible, stays within the block's width, is not clipped by an
// overflow ancestor, stays inside the viewport and does not overlap another
// block's text; and the user cannot scroll the page horizontally. `noun` names
// the page in the scrolling failure message, or `subject` names it whole.
// Text belongs to the innermost block that holds it, so a block that contains
// another (a list item with a nested list) is measured by its own text. With
// `scrollContainers`, text inside an `overflow-x: auto` or `scroll` ancestor
// may extend past the viewport while that container stays inside it, since
// the user can scroll the container to the text, as long as the text does not
// start before the container's scroll origin. Ancestors above the container
// are then checked for clipping the container horizontally, not the text.
//
// Two deliberate differences from expectLabelsFit:
// - Text may extend above or below its own box. Headings with a tight line
//   height paint glyphs past their line box; that is not clipping, and overlap
//   with other text is checked directly. Overlap compares the glyphs' painted
//   height: a text box spans the font's full ascent and descent, so large text
//   without descenders on a tight line height reaches into the next line's box
//   while painting nothing there.
// - A design system may set `overflow-x: hidden` on body, as USWDS does
//   (uswds-elements/_body.scss), and that propagates to the viewport. Overflow
//   past the right edge is then clipped, not scrollable, so
//   `scrollWidth > clientWidth` alone is not user-visible scrolling. Clipped
//   text fails the viewport check instead.
export async function expectBlockTextFits(
  page,
  { selector, count, noun, subject = `${noun} page`, scrollContainers = false },
) {
  const audit = await page.locator(selector).evaluateAll((blocks, scrolls) => {
    const problems = [];
    const fragments = [];
    const viewportWidth = document.documentElement.clientWidth;
    const blockSet = new Set(blocks);
    for (const [index, block] of blocks.entries()) {
      const bounds = block.getBoundingClientRect();
      if (bounds.width < 1 || bounds.height < 1) {
        problems.push(`Block ${index + 1} is not painted`);
        continue;
      }
      const walker = document.createTreeWalker(
        block,
        window.NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.textContent;
        if (!value.trim()) continue;
        let owner = node.parentElement;
        while (!blockSet.has(owner)) owner = owner.parentElement;
        if (owner !== block) continue;
        const label = value.replace(/\s+/g, " ").trim().slice(0, 60);
        const range = document.createRange();
        range.setStart(node, value.length - value.trimStart().length);
        range.setEnd(node, value.trimEnd().length);
        const rects = [...range.getClientRects()].filter(
          (rect) => rect.width >= 1 && rect.height >= 1,
        );
        if (!rects.length) problems.push(`Text is not painted: ${label}`);
        const textStyle = getComputedStyle(node.parentElement);
        const color = textStyle.color.match(/^rgba?\(([^)]+)\)$/);
        const alpha = color
          ? (color[1].split(/[, /]+/).map(Number)[3] ?? 1)
          : 0;
        if (alpha < 0.01) problems.push(`Text is transparent: ${label}`);
        let scroller = scrolls ? node.parentElement : null;
        while (
          scroller &&
          scroller !== document.body &&
          !["auto", "scroll"].includes(getComputedStyle(scroller).overflowX)
        )
          scroller = scroller.parentElement;
        if (scroller === document.body) scroller = null;
        const scrollerBox = scroller?.getBoundingClientRect();
        const scrollOrigin =
          scroller &&
          scrollerBox.left + scroller.clientLeft - scroller.scrollLeft;
        let pastScroller = false;
        for (
          let ancestor = node.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = getComputedStyle(ancestor);
          if (style.visibility !== "visible" || Number(style.opacity) < 0.01)
            problems.push(`Text is hidden: ${label}`);
          const box = ancestor.getBoundingClientRect();
          const clipsX = ["hidden", "clip"].includes(style.overflowX);
          const clipsY = ["hidden", "clip"].includes(style.overflowY);
          for (const rect of rects) {
            const across = pastScroller ? scrollerBox : rect;
            if (
              (clipsX &&
                (across.left < box.left - 1 || across.right > box.right + 1)) ||
              (clipsY &&
                (rect.top < box.top - 1 || rect.bottom > box.bottom + 1))
            ) {
              problems.push(`Text is clipped by ${ancestor.tagName}: ${label}`);
              break;
            }
          }
          if (ancestor === scroller) pastScroller = true;
        }
        if (
          scrollerBox &&
          (scrollerBox.left < -1 || scrollerBox.right > viewportWidth + 1)
        )
          problems.push(
            `Scroll container must stay inside the viewport: ${label}`,
          );
        const shown = /upper|capital/.test(textStyle.textTransform)
          ? value.toUpperCase()
          : value;
        const context = document.createElement("canvas").getContext("2d");
        context.font = `${textStyle.fontStyle} ${textStyle.fontWeight} ${textStyle.fontSize} ${textStyle.fontFamily}`;
        const metrics = context.measureText(shown.trim());
        for (const rect of rects) {
          if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)
            problems.push(`Text extends outside block ${index + 1}: ${label}`);
          if (!scroller && (rect.left < -1 || rect.right > viewportWidth + 1))
            problems.push(`Text must stay inside the viewport: ${label}`);
          if (scroller && rect.left < scrollOrigin - 1)
            problems.push(
              `Text must stay reachable in its scroll container: ${label}`,
            );
          const baseline =
            rect.top +
            (rect.height -
              metrics.fontBoundingBoxAscent -
              metrics.fontBoundingBoxDescent) /
              2 +
            metrics.fontBoundingBoxAscent;
          fragments.push({
            block: index,
            label,
            rect: {
              left: rect.left,
              right: rect.right,
              top: Math.max(
                rect.top,
                baseline - metrics.actualBoundingBoxAscent,
              ),
              bottom: Math.min(
                rect.bottom,
                baseline + metrics.actualBoundingBoxDescent,
              ),
            },
          });
        }
      }
    }
    for (const [position, first] of fragments.entries())
      for (const second of fragments.slice(position + 1))
        if (
          first.block !== second.block &&
          Math.min(first.rect.right, second.rect.right) -
            Math.max(first.rect.left, second.rect.left) >
            1 &&
          Math.min(first.rect.bottom, second.rect.bottom) -
            Math.max(first.rect.top, second.rect.top) >
            1
        )
          problems.push(`Text overlaps: ${first.label} / ${second.label}`);
    const html = getComputedStyle(document.documentElement).overflowX;
    const viewportOverflow =
      html === "visible" ? getComputedStyle(document.body).overflowX : html;
    return {
      blockCount: blocks.length,
      fragmentCount: fragments.length,
      problems: [...new Set(problems)],
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth,
      viewportOverflow,
    };
  }, scrollContainers);
  expect(audit.blockCount, "Text block count").toBe(count);
  expect(
    audit.fragmentCount,
    "Painted text fragment count",
  ).toBeGreaterThanOrEqual(count);
  expect(audit.problems, `Problems: ${audit.problems.join("; ")}`).toEqual([]);
  const userScrollable =
    audit.scrollWidth > audit.viewportWidth &&
    !["hidden", "clip"].includes(audit.viewportOverflow);
  expect(
    userScrollable,
    `${subject} must not scroll horizontally: ${audit.scrollWidth}px content in a ${audit.viewportWidth}px viewport with overflow-x ${audit.viewportOverflow}`,
  ).toBe(false);
}

// The text around a popup control and the items of its open popup are
// painted, visible and unclipped, each element's text stays inside its own
// box, and the page does not scroll horizontally. `text` selects the label,
// hint and error elements outside the popup; `popups` selects the popups, of
// which only those shown are read, and `popupItems` the items inside them, of
// which only those shown are checked. A shown popup may clip its items
// vertically, since it scrolls them, and an input scrolls its own value, which
// is not a text node. Unlike expectLabelsFit, the number of elements follows
// the items the popup shows and overlap is not checked; unlike
// expectBlockTextFits, text may not extend above or below its own box.
export async function expectPopupContentFits(
  page,
  { text, popups, popupItems },
) {
  const result = await page.evaluate(
    ({ textSelector, popupSelector, itemSelector }) => {
      const lists = [...document.querySelectorAll(popupSelector)].filter(
        (popup) =>
          getComputedStyle(popup).display !== "none" &&
          popup.getBoundingClientRect().width > 0,
      );
      const problems = [];
      let fragments = 0;
      const elements = [
        ...document.querySelectorAll(textSelector),
        ...lists.flatMap((popup) =>
          [...popup.querySelectorAll(itemSelector)].filter(
            (element) => getComputedStyle(element).display !== "none",
          ),
        ),
      ];
      const nameOf = (element) => element.className || element.tagName;
      for (const element of elements) {
        const own = element.getBoundingClientRect();
        if (own.width <= 0 || own.height <= 0)
          problems.push(`Text has no box: ${nameOf(element)}`);
        for (let parent = element; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (
            style.display === "none" ||
            style.visibility !== "visible" ||
            Number(style.opacity) < 0.01
          )
            problems.push(`Text is hidden by ${nameOf(parent)}`);
          const alpha =
            style.color
              .match(/^rgba?\(([^)]+)\)$/)?.[1]
              .split(/[, /]+/)
              .map(Number)[3] ??
            Number(style.color.match(/\/\s*([\d.]+)\)$/)?.[1] ?? 1);
          if (alpha < 0.01)
            problems.push(`Text is transparent in ${nameOf(parent)}`);
        }
        const walker = document.createTreeWalker(
          element,
          window.NodeFilter.SHOW_TEXT,
        );
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const value = node.textContent;
          if (!value.trim()) continue;
          const range = document.createRange();
          range.setStart(node, value.length - value.trimStart().length);
          range.setEnd(node, value.trimEnd().length);
          const rects = [...range.getClientRects()];
          if (!rects.length) problems.push(`No rendered text: ${value.trim()}`);
          for (const rect of rects) {
            fragments += 1;
            if (
              rect.left < own.left - 1 ||
              rect.right > own.right + 1 ||
              rect.top < own.top - 1 ||
              rect.bottom > own.bottom + 1
            )
              problems.push(`Text leaves ${nameOf(element)}: ${value.trim()}`);
            for (let parent = element; parent; parent = parent.parentElement) {
              const style = getComputedStyle(parent);
              const box = parent.getBoundingClientRect();
              if (
                ["hidden", "clip"].includes(style.overflowX) &&
                (rect.left < box.left - 1 || rect.right > box.right + 1)
              )
                problems.push(
                  `Text clipped by ${nameOf(parent)}: ${value.trim()}`,
                );
              if (
                !lists.includes(parent) &&
                ["hidden", "clip"].includes(style.overflowY) &&
                (rect.top < box.top - 1 || rect.bottom > box.bottom + 1)
              )
                problems.push(
                  `Text clipped vertically by ${nameOf(parent)}: ${value.trim()}`,
                );
            }
          }
        }
      }
      return {
        count: elements.length,
        fragments,
        problems,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    },
    { textSelector: text, popupSelector: popups, itemSelector: popupItems },
  );
  expect(result.count, "Checked text element count").toBeGreaterThan(0);
  expect(result.fragments, "Rendered text fragment count").toBeGreaterThan(0);
  expect(result.problems, `Problems: ${result.problems.join("; ")}`).toEqual(
    [],
  );
  expect(
    result.scrollWidth,
    "The page must not scroll horizontally",
  ).toBeLessThanOrEqual(result.clientWidth);
}

// The text inside every element matching `selector` is painted, visible and
// not clipped: each rendered text fragment is measured against its ancestors
// whose overflow is hidden or clip. At least `minimum` elements and fragments
// must be found. Merely comparing scrollWidth with clientWidth misses clipped
// descendants and makes an intentionally scrollable grid, such as a calendar,
// indistinguishable from lost text.
export async function expectTextUnclipped(page, selector, minimum = 1) {
  const audit = await page.locator(selector).evaluateAll((elements) => {
    const problems = [];
    let fragments = 0;
    for (const [index, element] of elements.entries()) {
      const elementBox = element.getBoundingClientRect();
      if (elementBox.width < 1 || elementBox.height < 1) {
        problems.push(`${index + 1}: zero-sized text container`);
        continue;
      }
      const walker = document.createTreeWalker(
        element,
        window.NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const raw = node.textContent;
        if (!raw.trim()) continue;
        const label = raw.trim().slice(0, 60);
        const range = document.createRange();
        range.setStart(node, raw.length - raw.trimStart().length);
        range.setEnd(node, raw.trimEnd().length);
        const rects = [...range.getClientRects()];
        if (!rects.length) problems.push(`${label}: no painted geometry`);
        if (rects.some((rect) => rect.width < 1 || rect.height < 1))
          problems.push(`${label}: zero-sized text fragment`);
        for (
          let parent = node.parentElement;
          parent;
          parent = parent.parentElement
        ) {
          const style = getComputedStyle(parent);
          if (
            style.display === "none" ||
            style.visibility !== "visible" ||
            Number(style.opacity) < 0.01 ||
            /^rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(style.color)
          )
            problems.push(`${label}: hidden or transparent text`);
          const box = parent.getBoundingClientRect();
          for (const rect of rects) {
            if (
              (["hidden", "clip"].includes(style.overflowX) &&
                (rect.left < box.left - 1 || rect.right > box.right + 1)) ||
              (["hidden", "clip"].includes(style.overflowY) &&
                (rect.top < box.top - 1 || rect.bottom > box.bottom + 1))
            )
              problems.push(
                `${label}: clipped by ${parent.tagName.toLowerCase()}`,
              );
          }
        }
        fragments += rects.length;
      }
    }
    return { count: elements.length, fragments, problems };
  });
  expect(
    audit.count,
    `${selector} visible text element count`,
  ).toBeGreaterThanOrEqual(minimum);
  expect(
    audit.fragments,
    `${selector} text fragment count`,
  ).toBeGreaterThanOrEqual(minimum);
  expect(
    audit.problems,
    `${selector} must have no clipped or hidden text`,
  ).toEqual([]);
}

// The text around some fields and the fields' controls fit the viewport.
// `text` and `controls` are lists of CSS selectors: each text element passes
// expectTextUnclipped, and each control must exist, have a box and sit inside
// the viewport. The value, or else the placeholder, of every input in the
// document matching the CSS selector `fields` must fit its content box; a
// problem names that text with `noun`. The page must not scroll horizontally,
// unless the CSS selector `overlay` matches, such as an open popup that has
// its own horizontal travel.
export async function expectFieldsAndTextFit(
  page,
  { text, controls, fields, overlay, noun = "field" },
) {
  await expectTextUnclipped(page, text.join(", "), text.length);
  const audit = await page.evaluate(
    ({ selectors, fieldSelector, overlaySelector, textNoun }) => {
      const problems = [];
      // An open overlay, such as a two-dimensional calendar grid, can have
      // separate horizontal navigation; surrounding page content must reflow
      // when the overlay is closed.
      if (
        !(overlaySelector && document.querySelector(overlaySelector)) &&
        document.documentElement.scrollWidth > window.innerWidth + 1
      ) {
        problems.push(
          `page requires horizontal scrolling: ${document.documentElement.scrollWidth} > ${window.innerWidth}`,
        );
      }
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (!element) {
          problems.push(`${selector}: missing`);
          continue;
        }
        const box = element.getBoundingClientRect();
        const left = box.left + window.scrollX;
        const right = box.right + window.scrollX;
        if (
          box.width < 1 ||
          box.height < 1 ||
          left < -1 ||
          right > window.innerWidth + 1
        )
          problems.push(
            `${selector}: outside ${window.innerWidth}px viewport (${left}, ${right})`,
          );
      }
      const context = document.createElement("canvas").getContext("2d");
      for (const input of document.querySelectorAll(fieldSelector)) {
        const style = getComputedStyle(input);
        const value = input.value || input.placeholder;
        if (!value) continue;
        context.font = style.font;
        const available =
          input.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight);
        if (context.measureText(value).width > available + 1)
          problems.push(`${textNoun} text does not fit ${input.id}: ${value}`);
      }
      return problems;
    },
    {
      selectors: [...text, ...controls],
      fieldSelector: fields,
      overlaySelector: overlay ?? "",
      textNoun: noun,
    },
  );
  expect(
    audit,
    "Fields and surrounding text must fit the zoomed viewport",
  ).toEqual([]);
}

// Removes every stylesheet so tests can read the unstyled document order.
export async function removeAuthorStyles(page) {
  await page
    .locator('link[rel="stylesheet"], style')
    .evaluateAll((elements) => elements.forEach((element) => element.remove()));
}

// Every element matching `selector`, its content boxes and its text lie
// between the viewport's left and right edges, and there are `count` of them
// (at least one when `count` is omitted). Where body has `overflow-x: hidden`,
// as USWDS sets it, that propagates to the viewport: content past the right
// edge is clipped rather than scrollable, so a scrollWidth comparison alone
// misses it.
export async function expectInsideViewport(page, { selector, count }) {
  const result = await page.locator(selector).evaluateAll((elements) => {
    const viewportWidth = document.documentElement.clientWidth;
    const problems = [];
    for (const element of elements) {
      const text = element.textContent.trim().replace(/\s+/g, " ").slice(0, 60);
      const name = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${text ? ` "${text}"` : ""}`;
      const range = document.createRange();
      range.selectNodeContents(element);
      for (const box of [
        element.getBoundingClientRect(),
        ...range.getClientRects(),
      ]) {
        const edge =
          (box.left < -1 && "starts") ||
          (box.right > viewportWidth + 1 && "ends");
        if (edge) {
          problems.push(
            `${name} ${edge} outside the viewport: it spans ${Math.round(box.left)} to ${Math.round(box.right)}px of ${viewportWidth}px`,
          );
          break;
        }
      }
    }
    return { count: elements.length, problems };
  });
  if (count === undefined) expect(result.count).toBeGreaterThan(0);
  else expect(result.count).toBe(count);
  expect(result.problems, result.problems.join("\n")).toEqual([]);
}

// Every `selector` match lies inside the viewport. Matches with a box, all but
// the `unboxed` ones, get the label fit check (expectLabelsFit), named `noun`
// in its messages. `unboxed` matches have no padding and a line height of 1,
// so the font's content box always overhangs the element box vertically
// without clipping any ink; they are checked horizontally and for overlap
// with every other `selector` match instead.
export async function expectControlsFit(page, { selector, unboxed, noun }) {
  await expectInsideViewport(page, { selector });
  const boxed = `${selector}:not(${unboxed})`;
  await expectLabelsFit(page, {
    selector: boxed,
    noun,
    count: await page.locator(boxed).count(),
  });
  const problems = await page.locator(unboxed).evaluateAll(
    (elements, { all, kind }) => {
      const found = [];
      const others = [...document.querySelectorAll(all)];
      for (const element of elements) {
        const name = element.textContent.trim();
        const box = element.getBoundingClientRect();
        if (box.width <= 0 || box.height <= 0) found.push(`${name} is hidden`);
        const range = document.createRange();
        range.selectNodeContents(element.firstChild);
        for (const rect of range.getClientRects())
          if (rect.left < box.left - 1 || rect.right > box.right + 1)
            found.push(`${name} text extends past its ${kind}`);
        for (const other of others) {
          if (other === element) continue;
          const next = other.getBoundingClientRect();
          if (
            Math.min(box.right, next.right) - Math.max(box.left, next.left) >
              1 &&
            Math.min(box.bottom, next.bottom) - Math.max(box.top, next.top) > 1
          )
            found.push(`${name} overlaps ${other.textContent.trim()}`);
        }
      }
      return found;
    },
    { all: selector, kind: noun.toLowerCase() },
  );
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

// The labels fit (expectLabelsFit) and lie between the viewport's left and
// right edges (expectInsideViewport), for labels in a fixed or scrolling panel
// that can run past the viewport while the page itself fits.
export async function expectLabelsOnScreen(page, labels) {
  await expectLabelsFit(page, labels);
  await expectInsideViewport(page, labels);
}

// No element matching `selector` has a painted ::before box that overlaps
// the element's own text. Each element must position an absolute ::before
// inside its own box; there must be at least one element, and at least as
// many text boxes compared as elements. `noun` and `part` name the element
// and its ::before in failure messages.
export async function expectBeforeBoxClearOfText(
  page,
  { selector, noun = "Label", part = "indicator" },
) {
  const result = await page.locator(selector).evaluateAll(
    (labels, names) => {
      const problems = [];
      let compared = 0;
      for (const [index, label] of labels.entries()) {
        const bounds = label.getBoundingClientRect();
        const style = getComputedStyle(label);
        const indicator = getComputedStyle(label, "::before");
        if (indicator.position !== "absolute") {
          problems.push(
            `${names.noun} ${index + 1} ${names.part} is not positioned`,
          );
          continue;
        }
        const left =
          bounds.left +
          Number.parseFloat(style.borderLeftWidth) +
          Number.parseFloat(indicator.left) +
          Number.parseFloat(indicator.marginLeft);
        const top =
          bounds.top +
          Number.parseFloat(style.borderTopWidth) +
          Number.parseFloat(indicator.top) +
          Number.parseFloat(indicator.marginTop);
        const box = {
          left,
          top,
          right: left + Number.parseFloat(indicator.width),
          bottom: top + Number.parseFloat(indicator.height),
        };
        if (
          ![box.left, box.top, box.right, box.bottom].every(Number.isFinite)
        ) {
          problems.push(
            `${names.noun} ${index + 1} ${names.part} box is unresolved`,
          );
          continue;
        }
        const walker = document.createTreeWalker(
          label,
          window.NodeFilter.SHOW_TEXT,
        );
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const value = node.textContent;
          if (!value.trim()) continue;
          const range = document.createRange();
          range.setStart(node, value.length - value.trimStart().length);
          range.setEnd(node, value.trimEnd().length);
          for (const rect of range.getClientRects()) {
            if (rect.width < 1) continue;
            compared += 1;
            if (
              Math.min(box.right, rect.right) - Math.max(box.left, rect.left) >
                1 &&
              Math.min(box.bottom, rect.bottom) - Math.max(box.top, rect.top) >
                1
            )
              problems.push(
                `${names.noun} ${index + 1} ${names.part} overlaps "${value.trim()}"`,
              );
          }
        }
      }
      return { labels: labels.length, compared, problems };
    },
    { noun, part },
  );
  expect(result.labels).toBeGreaterThan(0);
  expect(result.compared).toBeGreaterThanOrEqual(result.labels);
  expect(result.problems, result.problems.join("\n")).toEqual([]);
}

// No line of text in one element matching `selector` overlaps a line of text
// in another by more than a pixel. Lines are compared as the boxes of their
// trimmed text, so a tight line height that lets glyphs reach past an
// element's own box is not an overlap.
export async function expectTextBlocksApart(page, { selector }) {
  const problems = await page.locator(selector).evaluateAll((blocks) => {
    const lines = blocks.map((block) => {
      const rects = [];
      const walker = document.createTreeWalker(
        block,
        window.NodeFilter.SHOW_TEXT,
      );
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const value = node.textContent;
        if (!value.trim()) continue;
        const range = document.createRange();
        range.setStart(node, value.length - value.trimStart().length);
        range.setEnd(node, value.trimEnd().length);
        rects.push(
          ...[...range.getClientRects()].filter((rect) => rect.width >= 1),
        );
      }
      return rects;
    });
    const name = (index) =>
      `"${blocks[index].textContent.trim().replace(/\s+/g, " ").slice(0, 30)}"`;
    const found = [];
    for (let first = 0; first < blocks.length; first += 1)
      for (let second = first + 1; second < blocks.length; second += 1)
        if (
          lines[first].some((a) =>
            lines[second].some(
              (b) =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
            ),
          )
        )
          found.push(`Lines of ${name(first)} and ${name(second)} overlap`);
    return found;
  });
  expect(problems, problems.join("\n")).toEqual([]);
}

// Every list item's text, nested items included, stays inside the viewport;
// every top-level item's text is painted, unclipped and inside its item, and
// items do not overlap. `items` selects every item, nested ones included,
// `topLevel` the `count` top-level items, and `noun` names the list in a
// failure.
export async function expectListItemsFit(
  page,
  count,
  { items, topLevel, noun = "List" },
) {
  await expectInsideViewport(page, { selector: items });
  await expectLabelsFit(page, {
    selector: topLevel,
    noun,
    count,
  });
}

// Makes the first text node of every element `selector` matches, such as
// each list item's text before a nested list or link, long enough to wrap
// onto several lines at 320px.
export async function lengthenFirstTextNode(page, selector) {
  await page.locator(selector).evaluateAll((items) => {
    for (const item of items)
      item.firstChild.textContent = `${item.firstChild.textContent.trim()} that continues with enough words to wrap across several lines on a narrow screen `;
  });
}

// Replaces the text of every element `selector` matches, such as a link
// label, with text long enough to wrap onto several lines at 320px, then
// waits for the page's fonts to settle.
export async function lengthenElementText(page, selector) {
  await page.locator(selector).evaluateAll((elements) => {
    for (const link of elements)
      link.textContent = `${link.textContent.trim()} with a title long enough to wrap across several lines on a narrow screen`;
  });
  await fontsSettled(page);
}

// Markers are painted on a white page, so a pixel darker than this on every
// channel is ink. It stays well above near-black: Linux Firefox draws a
// nested circle bullet as a one-pixel antialiased ring whose darkest pixels
// are only about 163 on every channel.
const inkThreshold = 224;
// A bullet or a number paints well over this many ink pixels at any zoom.
const minimumMarkerInk = 4;

// Each list item `items` selects paints its bullet or number level with its
// first line of text, left of the item. The marker may overhang its list's
// padding by up to one more indent, but never past the viewport or a
// clipping ancestor. Ink at the left edge of that space means the marker is
// cut off there. `capture` returns a full-page PNG and its scale, as
// `capturePage` does. Each item is named by its closest `lists` match. The
// ink test assumes a white page behind the markers.
export async function expectMarkersBesideItems(
  page,
  capture = capturePage,
  { items, lists },
) {
  const regions = await page.locator(items).evaluateAll(
    (elements, listSelector) =>
      elements.map((item, index) => {
        const list = item.parentElement.getBoundingClientRect();
        const box = item.getBoundingClientRect();
        let visibleLeft = Math.max(0, list.left - (box.left - list.left));
        for (
          let ancestor = item.parentElement;
          ancestor && ancestor !== document.body;
          ancestor = ancestor.parentElement
        ) {
          if (getComputedStyle(ancestor).overflowX === "visible") continue;
          visibleLeft = Math.max(
            visibleLeft,
            ancestor.getBoundingClientRect().left + ancestor.clientLeft,
          );
        }
        const walker = document.createTreeWalker(
          item,
          window.NodeFilter.SHOW_TEXT,
        );
        let firstLine;
        while (!firstLine && walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          firstLine = range.getClientRects()[0];
        }
        return {
          item: `${item.closest(listSelector).tagName.toLowerCase()} item ${index + 1}: ${item.firstChild.textContent.trim().slice(0, 40)}`,
          left: visibleLeft + window.scrollX,
          right: box.left + window.scrollX,
          top: (firstLine?.top ?? box.top) + window.scrollY,
          bottom: (firstLine?.bottom ?? box.top) + window.scrollY,
        };
      }),
    lists,
  );
  expect(regions.length, "Marked item count").toBeGreaterThan(0);
  const { screenshot, pixelsPerCssPixel } = await capture(page);
  const problems = [];
  for (const region of regions) {
    const left = Math.ceil(region.left * pixelsPerCssPixel);
    const right = Math.floor(region.right * pixelsPerCssPixel);
    const top = Math.ceil(region.top * pixelsPerCssPixel);
    const bottom = Math.min(
      Math.floor(region.bottom * pixelsPerCssPixel),
      screenshot.height,
    );
    if (right - left < 2 || bottom - top < 2) {
      problems.push(`${region.item}: no room beside the item for a marker`);
      continue;
    }
    let ink = 0;
    let firstInkColumn = Infinity;
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const offset = (y * screenshot.width + x) * 4;
        if (
          [0, 1, 2].every(
            (channel) => screenshot.data[offset + channel] < inkThreshold,
          )
        ) {
          ink += 1;
          firstInkColumn = Math.min(firstInkColumn, x);
        }
      }
    }
    if (ink < minimumMarkerInk)
      problems.push(`${region.item}: marker is not painted beside the item`);
    else if (firstInkColumn <= left)
      problems.push(`${region.item}: marker is cut off`);
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

// On a scrolled page whose `#sticky-heading` is pinned to the top, the element
// at `locator` (or with `target: "label"`, its first label) lies below the
// header and inside the viewport, and a hit test lands on it. `hit` is where
// the test probes: the `center`; the vertical middle at most `startInset` px
// in from the left edge (`start`; by default 12, where a USWDS checkbox label
// draws its box); or 2px below the middle of the top edge (`top`), where the
// hit must be the target itself, not a descendant. A `tall` target may extend
// past the bottom of the viewport as long as its top edge is on screen.
// Chromium scrolls by whole pixels, so a target it scrolls in from below can
// end a fraction of a pixel past the viewport's bottom edge; under a pixel
// counts as inside, as it does for the pinned header's top. Any target may
// extend a further `slack` px past the bottom, for browsers that leave a
// focused box's fractional edge past it instead of scrolling (the
// identifier's required link: 1.33px in Firefox).
export async function expectClearOfStickyHeader(locator, options = {}) {
  const {
    target = "self",
    hit = "center",
    startInset = 12,
    tall = false,
    slack = 0,
  } = options;
  if (!["center", "start", "top"].includes(hit))
    throw new Error(`Unknown sticky header hit point: ${hit}`);
  const { name, placement } = await locator.evaluate(
    (element, probe) => {
      const subject = probe.target === "label" ? element.labels[0] : element;
      const rect = subject.getBoundingClientRect();
      const header = document
        .querySelector("#sticky-heading")
        .getBoundingClientRect();
      const point = {
        center: [rect.x + rect.width / 2, rect.y + rect.height / 2],
        start: [
          rect.x + Math.min(rect.width / 2, probe.startInset),
          rect.y + rect.height / 2,
        ],
        top: [rect.x + rect.width / 2, rect.y + 2],
      }[probe.hit];
      const found = document.elementFromPoint(...point);
      return {
        name: subject.id || subject.textContent.replace(/\s+/g, " ").trim(),
        placement: {
          scrolled: window.scrollY > 0,
          headerPinned: Math.abs(header.top) < 1 && header.bottom > 0,
          belowHeader: rect.top >= header.bottom,
          inViewport: probe.tall
            ? rect.top + 2 < window.innerHeight
            : rect.bottom < window.innerHeight + 1 + probe.slack,
          uncovered:
            probe.hit === "top" ? found === subject : subject.contains(found),
        },
      };
    },
    { target, hit, startInset, tall, slack },
  );
  expect(
    placement,
    `${name} must be visible and not covered by the sticky header`,
  ).toEqual({
    scrolled: true,
    headerPinned: true,
    belowHeader: true,
    inViewport: true,
    uncovered: true,
  });
}

// The element at `locator` lies entirely inside the viewport, and hit tests 2px
// in from each corner and at its center land on it, so nothing covers it.
export async function expectInViewAndUncovered(locator) {
  const problems = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const name =
      element.id || `${element.tagName.toLowerCase()}.${element.className}`;
    if (
      rect.top < 0 ||
      rect.left < 0 ||
      rect.bottom > window.innerHeight ||
      rect.right > window.innerWidth
    )
      return [
        `${name} at ${JSON.stringify(rect)} is outside the ${window.innerWidth}x${window.innerHeight} viewport`,
      ];
    return [
      [rect.left + 2, rect.top + 2],
      [rect.right - 2, rect.top + 2],
      [rect.left + 2, rect.bottom - 2],
      [rect.right - 2, rect.bottom - 2],
      [(rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2],
    ]
      .filter(([x, y]) => !element.contains(document.elementFromPoint(x, y)))
      .map(([x, y]) => `${name} is covered at ${x},${y}`);
  });
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

// Focus not obscured (minimum): some point down the middle of the focused
// element at `locator` is the top element at that point, so it is not entirely
// covered. expectInViewAndUncovered is stricter and needs all of it in view and
// uncovered. WebKit can dispatch Tab focus before its own focus scroll commits,
// so this polls the browser's scroll, never scrolls the target itself, and
// checks again two frames later.
export async function expectFocusNotObscured(page, locator) {
  const visible = () =>
    locator.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const x = Math.min(
        window.innerWidth - 1,
        Math.max(0, box.left + box.width / 2),
      );
      const top = Math.max(0, box.top);
      const bottom = Math.min(window.innerHeight, box.bottom);
      if (top >= bottom) return false;
      for (
        let y = top + 2;
        y < bottom - 2;
        y += Math.max(1, (bottom - top) / 5)
      ) {
        const hit = document.elementFromPoint(x, y);
        if (hit === element || element.contains(hit)) return true;
      }
      return false;
    });
  await expect
    .poll(visible, {
      message: "Focused control must not be entirely obscured",
      timeout: 1500,
      interval: 50,
    })
    .toBe(true);
  await nextFrames(page);
  expect(await visible(), "Focused control must not be entirely obscured").toBe(
    true,
  );
}
