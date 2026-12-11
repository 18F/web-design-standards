import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import {
  expectEachTextContrast,
  expectFocusRingContrast,
  expectFocusRingPainted,
  expectTextContrast,
  nonTextContrastMinimum,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { stickyViewport } from "#support/layout.mjs";
import { expectPaintedFocus } from "#support/pixels.mjs";
import {
  example,
  expectFocusedPart,
  scrollContainers,
  sortableTabStops,
  sortButtons,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";
import {
  centerInView,
  columnOf,
  controlImage,
  expectForcedColorsKeepSortCues,
  expectIconShapesMatchSort,
  paintedIcon,
  sortEveryState,
  unfocusedImages,
} from "#components/usa-table/paint.mjs";

/** The computed outline of the focused control, as the color the ring paints. */
async function focusOutlineColor(control) {
  const outline = await control.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.outlineColor,
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
    };
  });
  expect(outline.width, "Focused control outline width").toBeGreaterThan(0);
  expect(outline.style, "Focused control outline style").not.toBe("none");
  return rgb(outline.color);
}

/**
 * The sortable story's Tab stops as locators, in the order of
 * sortableTabStops: each scroll container, then its table's sort buttons.
 */
async function sortableStops(page) {
  const stops = [];
  for (const [index, table] of (await tables(page).all()).entries())
    stops.push(
      scrollContainers(page).nth(index),
      ...(await sortButtons(table).all()),
    );
  expect(stops, "Sortable Tab stops").toHaveLength(sortableTabStops.length);
  return stops;
}

/**
 * Scenario: Tab from the sentinel through every scroll container and sort
 * button of the sortable story.
 * Expected: each sort button paints its computed outline color on all four
 * sides with unbroken edges, and each scroll container paints its ring on
 * all four sides.
 */
async function expectFocusRingOnEachStop(page) {
  const stops = await sortableStops(page);
  const before = await unfocusedImages(page, stops);
  for (const [index, part] of sortableTabStops.entries()) {
    await page.keyboard.press("Tab");
    await expectFocusedPart(page, part);
    if (part.startsWith("container ")) {
      await centerInView(stops[index]);
      await expectFocusRingPainted(page, stops[index]);
    } else
      expectPaintedFocus(
        before[index],
        await controlImage(page, stops[index]),
        await focusOutlineColor(stops[index]),
      );
  }
}

/** Every caption, header, cell and link in the example. */
const tableText = (page) => example(page).locator(":is(caption, th, td, a)");

/**
 * The column label a stacked table paints before each cell's value, with
 * its colors. Cells whose label is not displayed (the stacked header's first
 * column) are skipped.
 */
async function expectStackedLabelContrast(page) {
  const cells = await example(page).locator("[data-label]").all();
  let labels = 0;
  for (const cell of cells) {
    const shown = await cell.evaluate(
      (element) => getComputedStyle(element, "::before").display !== "none",
    );
    if (!shown) continue;
    labels += 1;
    await expectTextContrast(cell, {
      state: "column label",
      colors: await solidColors(cell, "::before"),
    });
  }
  expect(labels, "Stacked column labels").toBeGreaterThan(0);
}

/**
 * Scenario: inspect every caption, header, cell and link of the example; a
 * stacked example also shows each cell's column label.
 * Expected: all text has at least 4.5:1 contrast with its background.
 */
async function expectTableTextContrast(page, { stacked = false } = {}) {
  await expectEachTextContrast(tableText(page), { minimumCount: 8 });
  if (stacked) await expectStackedLabelContrast(page);
}

/**
 * Scenario: put the sortable story in all three sort states and inspect
 * every sort icon idle and hovered.
 * Expected: each icon's solid color has at least 3:1 contrast with the
 * header fill it sits on.
 */
async function expectIconContrastInEveryState(page) {
  await sortEveryState(page);
  const buttons = await sortButtons(example(page)).all();
  expect(buttons, "Sort buttons").toHaveLength(21);
  for (const button of buttons) {
    const column = await columnOf(button);
    const idle = await paintedIcon(page, button);
    expect(idle.ratio, `"${column}" idle icon`).toBeGreaterThanOrEqual(
      nonTextContrastMinimum,
    );
    await button.hover();
    const hovered = await paintedIcon(page, button);
    expect(hovered.ratio, `"${column}" hovered icon`).toBeGreaterThanOrEqual(
      nonTextContrastMinimum,
    );
    await page.mouse.move(0, 0);
  }
}

/**
 * Scenario: Tab to the states table's unsorted Name button and its sorted
 * Order admitted to union button, and sample the colors on both sides of
 * each ring.
 * Expected: each ring has at least 3:1 contrast with every prevalent
 * adjacent color, including the header fill around the button.
 */
async function expectSortButtonRingContrast(page) {
  const buttons = sortButtons(tables(page).first());
  const controls = [buttons.nth(0), buttons.nth(1)];
  const before = await unfocusedImages(page, controls);
  await page.keyboard.press("Tab");
  for (const [index, part] of [
    "sort Name",
    "sort Order admitted to union",
  ].entries()) {
    await page.keyboard.press("Tab");
    await expectFocusedPart(page, part);
    expectFocusRingContrast(
      before[index],
      await controlImage(page, controls[index]),
      await focusOutlineColor(controls[index]),
    );
  }
}

/**
 * Scenario: Tab to the scrollable example's container and sample the colors
 * on both sides of its ring.
 * Expected: the ring has at least 3:1 contrast with the page outside and the
 * table inside.
 */
async function expectContainerRingContrast(page) {
  const container = scrollContainers(page).first();
  const [before] = await unfocusedImages(page, [container]);
  await page.keyboard.press("Tab");
  expect(
    await container.evaluate((element) => element === document.activeElement),
    "The scroll container must hold focus",
  ).toBe(true);
  expectFocusRingContrast(
    before,
    await controlImage(page, container),
    await focusOutlineColor(container),
  );
}

/**
 * Scenario: remove all hue from the page and compare every sort icon, then
 * sort the types table's Month column descending and compare its icons
 * again.
 * Expected: the sorted ascending column shows an up arrow, the sorted
 * descending column a down arrow and every other column a two-way arrow, so
 * shape alone tells which column is sorted and in which order.
 */
async function expectIconShapeShowsSort(page) {
  await page.addStyleTag({ content: "html { filter: grayscale(1); }" });
  for (const table of await tables(page).all())
    await expectIconShapesMatchSort(page, table);
  await sortEveryState(page);
  await expectIconShapesMatchSort(page, typesTable(page));
}

/**
 * The focused link lies at least partly outside the sticky header row,
 * which is opaque and covers everything under it.
 */
async function expectFocusedLinkVisible(page) {
  const state = await page.evaluate(() => {
    const link = document.activeElement;
    const header = link
      .closest("table")
      .querySelector("thead")
      .getBoundingClientRect();
    const rects = [...link.getClientRects()];
    return {
      name: link.textContent.replace(/\s+/g, " ").trim(),
      top: Math.round(Math.min(...rects.map(({ top }) => top))),
      bottom: Math.round(Math.max(...rects.map(({ bottom }) => bottom))),
      header: [Math.round(header.top), Math.round(header.bottom)],
      hidden: rects.every(
        (rect) =>
          rect.top >= header.top &&
          rect.bottom <= header.bottom &&
          rect.left >= header.left &&
          rect.right <= header.right,
      ),
    };
  });
  expect(
    state.hidden,
    `Focused link "${state.name}" at ${state.top} to ${state.bottom} must not be entirely hidden behind the sticky header at ${state.header.join(" to ")}`,
  ).toBe(false);
}

/**
 * Scenario: from the sentinel on one side of the sticky header table, press
 * `key` through every row header link to the sentinel on the other side.
 * Expected: each focused link stays at least partly visible below the
 * pinned header row.
 */
async function expectLinksVisibleMovingWith(page, key, from, to) {
  const links = await example(page).locator("tbody a").count();
  expect(links, "Row header links").toBeGreaterThan(8);
  await page.locator(from).focus();
  for (let step = 0; step < links; step += 1) {
    await page.keyboard.press(key);
    expect(
      await page.evaluate(() => document.activeElement.matches("tbody a")),
      `Step ${step + 1} must focus a row header link`,
    ).toBe(true);
    await expectFocusedLinkVisible(page);
  }
  await page.keyboard.press(key);
  await expectFocusedPart(page, to.slice(1));
}

describe("default variant", () => {
  test("[TB-V02] Captions, headers and cells have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("default");
    await expectTableTextContrast(page);
  });
});

describe("borderless variant", () => {
  test("[TB-V02] Captions, headers and cells have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("borderless");
    await expectTableTextContrast(page);
  });
});

describe("striped variant", () => {
  test("[TB-V02] Captions, headers and cells have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("striped");
    await expectTableTextContrast(page);
  });
});

describe("sortable variant", () => {
  test("[TB-V01] Keyboard focus paints a ring on each scroll container and sort button", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectFocusRingOnEachStop(page);
  });

  test("[TB-V02] Captions, headers and cells have at least 4.5:1 contrast in every sort state", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await sortEveryState(page);
    await expectTableTextContrast(page);
  });

  test("[TB-V03] Sort icons have at least 3:1 contrast in every sort state", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectIconContrastInEveryState(page);
  });

  /**
   * Scenario: Tab to the states table's unsorted Name button and its sorted
   * Order admitted to union button and sample the colors on both sides of
   * each focus ring.
   * Expected: each ring has at least 3:1 contrast with the gray or blue
   * header fill around the button.
   */
  test(
    "[TB-V04] The sort button focus ring has at least 3:1 contrast with the header",
    { tags: ["TB-SORT-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await expectSortButtonRingContrast(page);
    },
  );

  test("[TB-V05] Sort icon shape shows the sorted column and order without color", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectIconShapeShowsSort(page);
  });

  /**
   * Scenario: emulate forced colors with the light palette, Tab to the first
   * scroll container and sort button, then put the sortable story in all
   * three sort states.
   * Expected: focus rings and every sort icon paint with at least 3:1
   * contrast with the Canvas behind them, and each icon keeps its shape.
   */
  test(
    "[TB-V06] Forced colors keep sort icons and focus rings visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openTable }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTable("sortable");
      await expectForcedColorsKeepSortCues(page);
    },
  );
});

describe("scrollable variant", () => {
  test("[TB-V01] Keyboard focus paints a ring on the scroll container", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await page.locator("#before-table").focus();
    await page.keyboard.press("Tab");
    await expectFocusRingPainted(page, scrollContainers(page).first());
  });

  test("[TB-V04] The scroll container focus ring has at least 3:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await expectContainerRingContrast(page);
  });
});

describe("scrollable-compact-striped variant", () => {
  test("[TB-V02] Captions, headers and cells have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable-compact-striped");
    await expectTableTextContrast(page);
  });
});

describe("stacked variant", () => {
  test("[TB-V02] Headers, cells and column labels have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked");
    await expectTableTextContrast(page, { stacked: true });
  });
});

describe("stacked-borderless variant", () => {
  test("[TB-V02] Headers, cells and column labels have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked-borderless");
    await expectTableTextContrast(page, { stacked: true });
  });
});

describe("stacked-header variant", () => {
  test("[TB-V02] Headers, cells and column labels have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked-header");
    await expectTableTextContrast(page, { stacked: true });
  });
});

describe("stacked-header-borderless variant", () => {
  test("[TB-V02] Headers, cells and column labels have at least 4.5:1 contrast", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked-header-borderless");
    await expectTableTextContrast(page, { stacked: true });
  });
});

describe("consumer sticky links example", () => {
  test("[TB-V07] Tab keeps each focused row link visible below the sticky header", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTable("sticky-links");
    await expectLinksVisibleMovingWith(
      page,
      "Tab",
      "#before-table",
      "#after-table",
    );
  });

  /**
   * Scenario: on a phone-sized viewport shorter than the sticky header
   * table, Shift+Tab from the sentinel after it through every row header
   * link. The page starts at its scroll end, where a link can already be in
   * view under the pinned header row.
   * Expected: each focused link stays at least partly visible below the
   * header row.
   */
  test(
    "[TB-V07] Shift+Tab keeps each focused row link visible below the sticky header",
    { tags: ["TB-STICKY-HEADER-FOCUS-OBSCURED"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(stickyViewport);
      await openTable("sticky-links");
      await expectLinksVisibleMovingWith(
        page,
        "Shift+Tab",
        "#after-table",
        "#before-table",
      );
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: remove the focus ring from every sort button.
   * Expected: the focus paint check rejects the missing outline style.
   */
  test(
    "[TB-V01] A sort button without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content:
          ".usa-table__header__button:focus { outline: none !important; }",
      });
      await expect(expectFocusRingOnEachStop(page)).rejects.toThrow(
        "Focused control outline style",
      );
    },
  );

  /**
   * Scenario: make the sort button focus ring transparent.
   * Expected: the focus paint check rejects a ring that paints no pixels.
   */
  test(
    "[TB-V01] A transparent sort button focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content:
          ".usa-table__header__button:focus { outline-color: transparent !important; }",
      });
      await expect(expectFocusRingOnEachStop(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: remove the focus ring from the scroll containers.
   * Expected: the focus paint check rejects the first container.
   */
  test(
    "[TB-V01] A scroll container without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content:
          ".usa-table-container--scrollable:focus { outline: none !important; }",
      });
      await expect(expectFocusRingOnEachStop(page)).rejects.toThrow(
        "Focused control must paint a focus ring",
      );
    },
  );

  /**
   * Scenario: color the table cells light gray (#adadad).
   * Expected: the text contrast check rejects the first cell.
   */
  test(
    "[TB-V02] Light cell text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("default");
      await page.addStyleTag({
        content: ".usa-table td { color: #adadad !important; }",
      });
      await expect(expectTableTextContrast(page)).rejects.toThrow(
        /must contrast at least 4\.5:1/,
      );
    },
  );

  /**
   * Scenario: color the stacked table's column labels light gray (#adadad)
   * while the values keep their color.
   * Expected: the text contrast check rejects the first label.
   */
  test(
    "[TB-V02] A light stacked column label fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("stacked");
      await page.addStyleTag({
        content:
          ".usa-table--stacked [data-label]::before { color: #adadad !important; }",
      });
      await expect(
        expectTableTextContrast(page, { stacked: true }),
      ).rejects.toThrow(/\(column label\) must contrast at least 4\.5:1/);
    },
  );

  /**
   * Scenario: fill the unsorted icons with light gray (#a9aeb1) on the gray
   * header.
   * Expected: the icon contrast check rejects the first unsorted icon.
   */
  test(
    "[TB-V03] A light unsorted icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content:
          ".usa-table th[data-sortable] .usa-table__header__button .usa-icon > g.unsorted { fill: #a9aeb1 !important; }",
      });
      await expect(expectIconContrastInEveryState(page)).rejects.toThrow(
        '"Name" idle icon',
      );
    },
  );

  /**
   * Scenario: color the scroll container's focus ring pale gray (#c6cace).
   * Expected: the ring contrast check rejects the ring.
   */
  test(
    "[TB-V04] A pale scroll container focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("scrollable");
      await page.addStyleTag({
        content:
          ".usa-table-container--scrollable:focus { outline-color: #c6cace !important; }",
      });
      await expect(expectContainerRingContrast(page)).rejects.toThrow(
        /must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: the sorted ascending column shows the unsorted two-way arrow
   * instead of its up arrow.
   * Expected: the icon shape check rejects that column's icon.
   */
  test(
    "[TB-V05] A sorted column showing the unsorted icon fails the icon shape check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content: `.usa-table th[aria-sort="ascending"] .usa-icon > g.ascending { fill: transparent !important; }
          .usa-table th[aria-sort="ascending"] .usa-icon > g.unsorted { fill: #1b1b1b !important; }`,
      });
      await expect(expectIconShapeShowsSort(page)).rejects.toThrow(
        '"Order admitted to union" icon',
      );
    },
  );

  /**
   * Scenario: emulate forced colors and paint the sorted icons in the Canvas
   * page color.
   * Expected: the forced-colors check rejects the invisible icon.
   */
  test(
    "[TB-V06] A sort icon in the page color fails the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openTable }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openTable("sortable");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          '.usa-table th[aria-sort="ascending"] .usa-icon > g.ascending { fill: Canvas !important; }',
      });
      await expect(expectForcedColorsKeepSortCues(page)).rejects.toThrow(
        "The icon must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: Tab to a row header link, then scroll the page so the link
   * sits under the pinned header row.
   * Expected: the sticky header check rejects the hidden link.
   */
  test(
    "[TB-V07] A link scrolled under the sticky header fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(stickyViewport);
      await openTable("sticky-links");
      await page.locator("#before-table").focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const link = page.locator(":focus");
      const top = await link.evaluate(
        (element) => element.getBoundingClientRect().top,
      );
      await page.evaluate((by) => window.scrollBy(0, by), top - 2);
      await expect(expectFocusedLinkVisible(page)).rejects.toThrow(
        "must not be entirely hidden behind the sticky header",
      );
    },
  );
});
