import { describe } from "vitest";
import { test, expect } from "#components/usa-typography/browser.mjs";

/**
 * Each heading in the example as Playwright's accessibility snapshot exposes
 * it, with its name and level, in reading order.
 */
async function expectHeadingOutline(page, expected) {
  const outline = (await page.locator("#typography-example").ariaSnapshot())
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- heading "));
  expect(outline, "Heading outline").toEqual(expected);
}

const typeSettingOutline = [
  '- heading "Page heading" [level=1]',
  '- heading "Section heading" [level=2]',
  '- heading "Section of the page" [level=3]',
  '- heading "Subsection of the page" [level=4]',
  '- heading "Subsection of the page" [level=5]',
];

/**
 * The accessibility snapshot of every list that is not nested in another,
 * in reading order. A nested list appears inside its parent item.
 */
async function expectListTrees(page, expected) {
  const trees = [];
  for (const list of await page
    .locator("#typography-example :is(ul, ol):not(li *)")
    .all())
    trees.push((await list.ariaSnapshot()).split("\n"));
  expect(trees, "List trees").toEqual(expected);
}

const items = (indent, text, count) =>
  Array(count).fill(`${indent}- listitem: ${text}`);

const typeSettingLists = [
  [
    "- list:",
    ...items("  ", "Unordered list item", 2),
    "  - listitem:",
    "    - text: Unordered list item",
    "    - list:",
    "      - listitem: Nested unordered list item",
    "      - listitem:",
    "        - text: Nested unordered list item",
    "        - list:",
    ...items("          ", "3rd level nesting", 3),
    ...items("      ", "Nested unordered list item", 2),
  ],
  [
    "- list:",
    "  - listitem: Ordered list item",
    "  - listitem:",
    "    - text: Ordered list item",
    "    - list:",
    ...items("      ", "Nested ordered list item", 4),
    "  - listitem: Ordered list item",
  ],
];

/**
 * The example table's accessibility snapshot. Row names, which only join the
 * row's cell text, are dropped, so each line names one caption or cell.
 */
async function expectTableTree(page) {
  const tree = (await page.locator("#typography-example table").ariaSnapshot())
    .split("\n")
    .map((line) => line.replace(/^(\s*- row) ".*":$/, "$1:"));
  expect(tree, "Table tree").toEqual([
    '- table "Bordered table":',
    "  - caption: Bordered table",
    "  - rowgroup:",
    "    - row:",
    '      - columnheader "Document title"',
    '      - columnheader "Description"',
    '      - columnheader "Year"',
    "  - rowgroup:",
    "    - row:",
    '      - rowheader "Declaration of Independence"',
    '      - cell "Statement adopted by the Continental Congress declaring independence from the British Empire."',
    '      - cell "1776"',
    "    - row:",
    '      - rowheader "Bill of Rights"',
    '      - cell "The first ten amendments of the U.S. Constitution guaranteeing rights and freedoms."',
    '      - cell "1791"',
    "    - row:",
    '      - rowheader "Declaration of Sentiments"',
    '      - cell "A document written during the Seneca Falls Convention outlining the rights that American women should be entitled to as citizens."',
    '      - cell "1848"',
    "    - row:",
    '      - rowheader "Emancipation Proclamation"',
    '      - cell "An executive order granting freedom to slaves in designated southern states."',
    '      - cell "1863"',
  ]);
}

describe("default variant", () => {
  /**
   * Expected: the two preview labels and the five sample headings are
   * headings at the level of their h3, h1, h2, h3, h4 and h5 elements.
   */
  test("[TY-S01] Each heading exposes its text as its name and its tag as its level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("default");
    await expectHeadingOutline(page, [
      '- heading "Line length" [level=3]',
      '- heading "Spacing" [level=3]',
      ...typeSettingOutline,
    ]);
  });

  /**
   * Scenario: the section heading is replaced with a paragraph styled to
   * look the same.
   * Expected: the heading check rejects the outline without it.
   */
  test(
    "[TY-S01] A paragraph styled as a heading fails the heading check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.locator(".example-spacing > h2").evaluate((heading) => {
        const paragraph = document.createElement("p");
        paragraph.className = "font-heading-xl text-bold";
        paragraph.textContent = heading.textContent;
        heading.replaceWith(paragraph);
      });
      await expect(
        expectHeadingOutline(page, [
          '- heading "Line length" [level=3]',
          '- heading "Spacing" [level=3]',
          ...typeSettingOutline,
        ]),
      ).rejects.toThrow("Heading outline");
    },
  );

  /**
   * Expected: the unordered list exposes three levels of nesting and the
   * ordered list two, each nested list inside the item it is indented under.
   */
  test("[TY-S02] Nested lists are exposed inside the item they are indented under", async ({
    page,
    openTypography,
  }) => {
    await openTypography("default");
    await expectListTrees(page, typeSettingLists);
  });

  /**
   * Scenario: the nested ordered list is replaced with indented paragraphs
   * that look like its items.
   * Expected: the list check rejects the ordered list without its nested
   * list.
   */
  test(
    "[TY-S02] A nested list made of indented paragraphs fails the list check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.locator("ol ol").evaluate((list) => {
        const block = document.createElement("div");
        block.className = "padding-left-4";
        for (const item of list.children) {
          const paragraph = document.createElement("p");
          paragraph.textContent = item.textContent;
          block.append(paragraph);
        }
        list.replaceWith(block);
      });
      await expect(expectListTrees(page, typeSettingLists)).rejects.toThrow(
        "List trees",
      );
    },
  );

  /**
   * Expected: the table is named by its caption, the first row holds three
   * column headers and every body row starts with a row header.
   */
  test("[TY-S03] The table is named by its caption with column and row headers", async ({
    page,
    openTypography,
  }) => {
    await openTypography("default");
    await expectTableTree(page);
  });

  /**
   * Scenario: every row header in the table body is replaced with a data
   * cell.
   * Expected: the table check rejects body rows without row headers.
   */
  test(
    "[TY-S03] A table body without row headers fails the table check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.locator("tbody th").evaluateAll((headers) => {
        for (const header of headers) {
          const cell = document.createElement("td");
          cell.textContent = header.textContent;
          header.replaceWith(cell);
        }
      });
      await expect(expectTableTree(page)).rejects.toThrow("Table tree");
    },
  );
});

describe("headings variant", () => {
  test("[TY-S01] Each heading exposes its text as its name and its tag as its level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("headings");
    await expectHeadingOutline(page, typeSettingOutline);
  });

  test("[TY-S02] Nested lists are exposed inside the item they are indented under", async ({
    page,
    openTypography,
  }) => {
    await openTypography("headings");
    await expectListTrees(page, typeSettingLists);
  });

  test("[TY-S03] The table is named by its caption with column and row headers", async ({
    page,
    openTypography,
  }) => {
    await openTypography("headings");
    await expectTableTree(page);
  });
});

describe("spacing variant", () => {
  test("[TY-S01] Each heading exposes its text as its name and its tag as its level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("spacing");
    await expectHeadingOutline(page, [
      '- heading "Heading 1" [level=1]',
      '- heading "Heading 2" [level=2]',
      '- heading "Heading 3" [level=3]',
      '- heading "Heading 3" [level=3]',
      '- heading "Heading 2 in a dark section" [level=2]',
      '- heading "Heading 2 in a section" [level=2]',
    ]);
  });

  test("[TY-S02] The list exposes its three items", async ({
    page,
    openTypography,
  }) => {
    await openTypography("spacing");
    await expectListTrees(page, [
      ["- list:", ...items("  ", "Unordered list item", 3)],
    ]);
  });
});

describe("fonts variant", () => {
  /**
   * Expected: each typeface's heading is a level 4 heading named with the
   * typeface and its font family class.
   */
  test("[TY-S01] Each heading exposes its text as its name and its tag as its level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("fonts");
    await expectHeadingOutline(page, [
      '- heading "Source Sans Pro (.font-family-sans)" [level=4]',
      '- heading "Merriweather (.font-family-serif)" [level=4]',
    ]);
  });
});

describe("consumer display example", () => {
  test("[TY-S01] Each heading exposes its text as its name and its tag as its level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("display");
    await expectHeadingOutline(page, [
      '- heading "Visit the national parks" [level=1]',
    ]);
  });

  test("[TY-S02] The list exposes its three items", async ({
    page,
    openTypography,
  }) => {
    await openTypography("display");
    await expectListTrees(page, [
      [
        "- list:",
        "  - listitem: Plan your visit before you arrive",
        "  - listitem: Check road and trail conditions",
        "  - listitem: Carry water on every hike",
      ],
    ]);
  });
});
