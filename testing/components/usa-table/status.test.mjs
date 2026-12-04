import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import { tabTo } from "#support/focus.mjs";
import {
  announcementTexts,
  expectAnnouncementNames,
  expectFocusedPart,
  expectSortedBy,
  sortButtonFor,
  sortableTabStops,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/**
 * Scenario: activate the sort button for `column` in the sortable table at
 * `index` twice with `activate`.
 * Expected: after each press that table's polite region names the table, the
 * column and the new order, focus stays on the button, and the other tables'
 * regions keep their text.
 */
async function expectSortAnnounced(page, index, column, activate) {
  const table = tables(page).nth(index);
  const button = sortButtonFor(table, column);
  const initial = await announcementTexts(page);
  for (const direction of ["ascending", "descending"]) {
    await activate(button);
    const texts = await announcementTexts(page);
    expectAnnouncementNames(texts[index], index, column, direction);
    expect(
      texts.filter((_, other) => other !== index),
      "Other announcement texts",
    ).toEqual(initial.filter((_, other) => other !== index));
    await expectFocusedPart(page, `sort ${column}`);
  }
  expect(
    await table.evaluate((element) =>
      element.nextElementSibling.getAttribute("aria-live"),
    ),
    "Announcement region aria-live",
  ).toBe("polite");
}

/** Tab from the sentinel to `button`, then press Enter on it. */
const pressEnter = (page) => async (button) => {
  if (!(await button.evaluate((element) => element === document.activeElement)))
    await tabTo(page, button, {
      from: "#before-table",
      limit: sortableTabStops.length,
    });
  await page.keyboard.press("Enter");
};

describe("sortable variant", () => {
  test("[TB-L01] Enter on a sort button announces the table, column and new order", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectSortAnnounced(page, 1, "Month", pressEnter(page));
    await expectSortedBy(typesTable(page), "Month", "descending");
  });

  test("[TB-L01] A click on a sort button announces the table, column and new order", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectSortAnnounced(page, 2, "Count", (button) => button.click());
  });

  test("[TB-L01] A click on the initially sorted column announces the reversed order", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    expectAnnouncementNames(
      (await announcementTexts(page))[0],
      0,
      "Order admitted to union",
      "ascending",
    );
    await sortButtonFor(
      tables(page).first(),
      "Order admitted to union",
    ).click();
    expectAnnouncementNames(
      (await announcementTexts(page))[0],
      0,
      "Order admitted to union",
      "descending",
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the types table's announcement region loses aria-live, so
   * USWDS no longer finds it and writes nothing.
   * Expected: the sort announcement check rejects the empty region.
   */
  test(
    "[TB-L01] A region without aria-live fails the sort announcement check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await typesTable(page).evaluate((table) =>
        table.nextElementSibling.removeAttribute("aria-live"),
      );
      await expect(
        expectSortAnnounced(page, 1, "Month", (button) => button.click()),
      ).rejects.toThrow(
        'The announcement must name "Sortable striped table with various content types", Month and ascending order, not ""',
      );
    },
  );
});
