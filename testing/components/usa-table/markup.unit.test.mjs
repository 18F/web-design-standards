import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-table/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { normalizeSpace } from "#support/text.mjs";

const server = useFixtureServer(startFixtureServer);

/** Parses `html` with JSDOM, runs `inspect` on its document and closes it. */
function inspectMarkup(html, inspect) {
  const dom = new JSDOM(html);
  try {
    return inspect(dom.window.document);
  } finally {
    dom.window.close();
  }
}

/**
 * Scenario: parse the original Twig output and inspect every table.
 * Expected: each table has a caption with text, every column header has
 * scope col, and every body row has one cell per column and starts with its
 * only header, a row header with scope row. In a stacked table every body
 * cell's data-label repeats its column header's text. Returns the problems
 * found.
 */
function headerStructureProblems(html) {
  return inspectMarkup(html, (document) => {
    const problems = [];
    const tables = [...document.querySelectorAll("table")];
    if (!tables.length) problems.push("No tables");
    for (const [tableIndex, table] of tables.entries()) {
      const label = `Table ${tableIndex + 1}`;
      const caption = table.querySelector(":scope > caption");
      if (!caption || !normalizeSpace(caption.textContent))
        problems.push(`${label} has no caption text`);
      const columns = [
        ...table.querySelectorAll(":scope > thead > tr > th"),
      ].map((header) => ({
        text: normalizeSpace(header.textContent),
        scope: header.getAttribute("scope"),
      }));
      if (!columns.length) problems.push(`${label} has no column headers`);
      for (const { text, scope } of columns)
        if (scope !== "col")
          problems.push(`${label} column header "${text}" has scope ${scope}`);
      const stacked = table.matches('[class*="usa-table--stacked"]');
      const rows = [...table.querySelectorAll(":scope > tbody > tr")];
      if (!rows.length) problems.push(`${label} has no body rows`);
      for (const [rowIndex, row] of rows.entries()) {
        const where = `${label} row ${rowIndex + 1}`;
        const cells = [...row.children];
        if (cells.length !== columns.length)
          problems.push(
            `${where} has ${cells.length} cells for ${columns.length} columns`,
          );
        const headers = cells.filter((cell) => cell.tagName === "TH");
        if (
          headers.length !== 1 ||
          cells[0] !== headers[0] ||
          headers[0].getAttribute("scope") !== "row"
        )
          problems.push(`${where} does not start with its one row header`);
        if (!stacked) continue;
        for (const [cellIndex, cell] of cells.entries()) {
          const cellLabel = cell.getAttribute("data-label");
          const column = columns[cellIndex]?.text;
          if (cellLabel !== column)
            problems.push(
              `${where} cell ${cellIndex + 1} label "${cellLabel}" differs from its column header "${column}"`,
            );
        }
      }
    }
    return problems;
  });
}

/**
 * Scenario: parse the original Twig output and inspect every table with a
 * sortable column.
 * Expected: the element right after the table is a polite announcement
 * region, where USWDS writes the sort announcement and which its script
 * requires. Returns the problems found.
 */
function announcementRegionProblems(html) {
  return inspectMarkup(html, (document) => {
    const problems = [];
    const tables = [...document.querySelectorAll("table")].filter((table) =>
      table.querySelector("th[data-sortable]"),
    );
    if (!tables.length) problems.push("No sortable tables");
    for (const [index, table] of tables.entries()) {
      const region = table.nextElementSibling;
      if (
        !region?.matches('.usa-table__announcement-region[aria-live="polite"]')
      )
        problems.push(
          `Sortable table ${index + 1} is not followed by a polite announcement region`,
        );
    }
    return problems;
  });
}

async function expectHeaderStructure(variant) {
  expect(
    headerStructureProblems(await rawMarkupFor(variant)),
    "Header structure problems",
  ).toEqual([]);
}

describe("default variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("default");
  });
});

describe("borderless variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("borderless"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "borderless");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("borderless");
  });
});

describe("striped variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("striped"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "striped");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("striped");
  });
});

describe("sticky-header variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sticky-header"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sticky-header");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("sticky-header");
  });
});

describe("sortable variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sortable"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sortable");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("sortable");
  });

  test("[TB-M03] Each sortable table is followed by a polite announcement region", async () => {
    expect(
      announcementRegionProblems(await rawMarkupFor("sortable")),
      "Announcement region problems",
    ).toEqual([]);
  });
});

describe("scrollable variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("scrollable"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "scrollable");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("scrollable");
  });
});

describe("scrollable-striped variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("scrollable-striped"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "scrollable-striped");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("scrollable-striped");
  });
});

describe("scrollable-compact variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("scrollable-compact"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "scrollable-compact");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("scrollable-compact");
  });
});

describe("scrollable-compact-striped variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("scrollable-compact-striped"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "scrollable-compact-striped");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("scrollable-compact-striped");
  });
});

describe("stacked variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("stacked"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("stacked");
  });
});

describe("stacked-borderless variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("stacked-borderless"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked-borderless");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("stacked-borderless");
  });
});

describe("stacked-header variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("stacked-header"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked-header");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("stacked-header");
  });
});

describe("stacked-header-borderless variant", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("stacked-header-borderless"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked-header-borderless");
  });

  test("[TB-M02] Each table has a caption and every body cell has a column and row header", async () => {
    await expectHeaderStructure("stacked-header-borderless");
  });
});

describe("consumer stacked page example", () => {
  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked-page");
  });
});

describe("consumer stacked header page example", () => {
  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "stacked-header-page");
  });
});

describe("consumer sortable sticky example", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sortable-sticky"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sortable-sticky");
  });

  test("[TB-M03] Each sortable table is followed by a polite announcement region", async () => {
    expect(
      announcementRegionProblems(await rawMarkupFor("sortable-sticky")),
      "Announcement region problems",
    ).toEqual([]);
  });
});

describe("consumer sticky links example", () => {
  test("[TB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sticky-links"));
  });

  test("[TB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sticky-links");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a header cell with two scope attributes, validated as raw text
   * and then parsed by JSDOM.
   * Expected: validation rejects the duplicate attribute, which JSDOM would
   * silently drop.
   */
  test(
    "[TB-M01-template] A duplicate attribute that parsing would drop fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<table><tr><th scope="col" scope="row">Year</th></tr></table>';
      await expectRuleViolation(raw, "no-dup-attr");
      const parsed = inspectMarkup(raw, (document) =>
        document.querySelector("th").getAttributeNames(),
      );
      expect(parsed, "Parsed header attributes").toEqual(["scope"]);
    },
  );

  /**
   * Scenario: two tables with the ID "t1".
   * Expected: validation rejects the duplicate ID.
   */
  test(
    "[TB-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<table id="t1"></table><table id="t1"></table>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a caption placed inside a table row.
   * Expected: validation rejects the caption's parent.
   */
  test(
    "[TB-M01] A caption inside a row fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<table><tbody><tr><caption>Documents</caption><td>1776</td></tr></tbody></table>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a row whose cells are left to close implicitly.
   * Expected: validation rejects the implicit close.
   */
  test(
    "[TB-M01] An implicitly closed cell fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<table><tbody><tr><td>Bill of Rights<td>1791</td></tr></tbody></table>",
        "no-implicit-close",
      );
    },
  );

  /**
   * Scenario: a table and its body left unclosed.
   * Expected: validation rejects the close order.
   */
  test(
    "[TB-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-table-container--scrollable"><table class="usa-table"><tbody></div>',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the default table's first row header becomes a data cell.
   * Expected: the header structure check reports the row without a row
   * header.
   */
  test(
    "[TB-M02] A row without a row header fails the header structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        /<th scope="row">(Declaration of Independence)<\/th>/,
        "<td>$1</td>",
      );
      expect(
        headerStructureProblems(markup),
        "Header structure problems",
      ).toEqual(["Table 1 row 1 does not start with its one row header"]);
    },
  );

  /**
   * Scenario: the default table's Year column header loses its scope.
   * Expected: the header structure check reports the missing scope.
   */
  test(
    "[TB-M02] A column header without a scope fails the header structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        '<th scope="col">Year</th>',
        "<th>Year</th>",
      );
      expect(
        headerStructureProblems(markup),
        "Header structure problems",
      ).toEqual(['Table 1 column header "Year" has scope null']);
    },
  );

  /**
   * Scenario: the default table's caption is removed.
   * Expected: the header structure check reports the missing caption.
   */
  test(
    "[TB-M02] A table without a caption fails the header structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        /<caption>[^<]*<\/caption>/,
        "",
      );
      expect(
        headerStructureProblems(markup),
        "Header structure problems",
      ).toEqual(["Table 1 has no caption text"]);
    },
  );

  /**
   * Scenario: the stacked table's first Year cell is labelled "Date".
   * Expected: the header structure check reports the label that differs
   * from its column header.
   */
  test(
    "[TB-M02] A stacked cell labelled unlike its column fails the header structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("stacked")).replace(
        '<td data-label="Year">1776</td>',
        '<td data-label="Date">1776</td>',
      );
      expect(
        headerStructureProblems(markup),
        "Header structure problems",
      ).toEqual([
        'Table 1 row 1 cell 3 label "Date" differs from its column header "Year"',
      ]);
    },
  );

  /**
   * Scenario: a paragraph is inserted between the second sortable table and
   * its announcement region.
   * Expected: the announcement region check reports that table.
   */
  test(
    "[TB-M03] A sortable table not followed by its region fails the announcement region check",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("sortable");
      const second = markup.indexOf("</table>", markup.indexOf("</table>") + 1);
      const broken = `${markup.slice(0, second)}</table><p>Inserted</p>${markup.slice(second + "</table>".length)}`;
      expect(
        announcementRegionProblems(broken),
        "Announcement region problems",
      ).toEqual([
        "Sortable table 2 is not followed by a polite announcement region",
      ]);
    },
  );
});
