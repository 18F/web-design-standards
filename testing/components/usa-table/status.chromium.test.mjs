import { describe } from "vitest";
import { axProperties, axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-table/browser.mjs";
import {
  announcementRegion,
  expectAnnouncementNames,
  expectSortedBy,
  sortButtonFor,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/**
 * Screen readers hear the sort through the accessibility tree, not the DOM:
 * the types table's region is exposed, polite and carries the announcement
 * for `column` in `direction` order.
 */
async function expectAnnouncementExposed(page, column, direction) {
  const region = announcementRegion(1);
  expect(
    await axProperties(page, region),
    "Types table announcement region in the accessibility tree",
  ).toMatchObject({ ignored: false, live: "polite" });
  expectAnnouncementNames(await axText(page, region), 1, column, direction);
}

async function expectSortsExposed(page) {
  for (const direction of ["ascending", "descending"]) {
    await sortButtonFor(typesTable(page), "Percent").click();
    await expectSortedBy(typesTable(page), "Percent", direction);
    await expectAnnouncementExposed(page, "Percent", direction);
  }
}

describe("sortable variant", () => {
  test("[TB-L02] The accessibility tree exposes each sort announcement in a polite region", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectSortsExposed(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: after a sort, the announcement's text is moved into an
   * aria-hidden span inside the region.
   * Expected: the announcement exposure check rejects the region for carrying
   * no text in the accessibility tree.
   */
  test(
    "[TB-L02] An announcement hidden from the accessibility tree fails the announcement exposure check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await sortButtonFor(typesTable(page), "Percent").click();
      await page.locator(announcementRegion(1)).evaluate((region) => {
        const hidden = document.createElement("span");
        hidden.setAttribute("aria-hidden", "true");
        hidden.append(...region.childNodes);
        region.append(hidden);
      });
      await expect(
        expectAnnouncementExposed(page, "Percent", "ascending"),
      ).rejects.toThrow(
        'The announcement must name "Sortable striped table with various content types", Percent and ascending order, not ""',
      );
    },
  );

  /**
   * Scenario: after a sort, the region loses aria-live.
   * Expected: the announcement exposure check rejects the region's
   * politeness.
   */
  test(
    "[TB-L02] A region without aria-live fails the announcement exposure check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await sortButtonFor(typesTable(page), "Percent").click();
      await page
        .locator(announcementRegion(1))
        .evaluate((region) => region.removeAttribute("aria-live"));
      await expect(
        expectAnnouncementExposed(page, "Percent", "ascending"),
      ).rejects.toThrow(
        "Types table announcement region in the accessibility tree",
      );
    },
  );
});
