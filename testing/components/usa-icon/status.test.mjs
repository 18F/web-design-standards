import { describe } from "vitest";
import { test, expect } from "#components/usa-icon/browser.mjs";
import { tabTo } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { galleryIcons } from "#components/usa-icon/fixture.mjs";
import {
  copiedMessages,
  copyButtons,
  filterField,
  iconsMatching,
  messageHolders,
} from "#components/usa-icon/gallery.mjs";
import { sampledTiles } from "#components/usa-icon/paint.mjs";

/** The paragraph after the filter field that gives the number of icons shown. */
const countRegion = (page) => page.locator("#icon-filter + p");

/** The count paragraph's text when the gallery shows `count` icons. */
const countText = (count) =>
  `${count} ${count === 1 ? "icon" : "icons"}. Click an icon to copy its code snippet.`;

/**
 * Scenario: Tab to the filter field and type "arrow", then "_upward".
 * Expected: the count paragraph is a polite live region, and after each it
 * gives the number of icons whose name or keywords
 * contain the text.
 */
async function expectCountAnnounced(page) {
  const region = countRegion(page);
  expect(await region.getAttribute("aria-live"), "Count region aria-live").toBe(
    "polite",
  );
  expect(normalizeSpace(await region.textContent()), "Count at load").toBe(
    countText(243),
  );
  await tabTo(page, filterField(page), { from: "#before-icon", limit: 1 });
  let query = "";
  for (const typed of ["arrow", "_upward"]) {
    query += typed;
    await page.keyboard.type(typed);
    await nextFrames(page);
    expect(
      normalizeSpace(await region.textContent()),
      `Count after typing ${query}`,
    ).toBe(countText((await iconsMatching(query)).length));
  }
}

/**
 * Scenario: click the first, middle and last copy button in turn.
 * Expected: every tile's message holder is an assertive live region, empty
 * at load, and each click shows the copied message in the clicked tile's
 * holder alone, removing the one before.
 */
async function expectCopiesAnnounced(page) {
  const icons = await galleryIcons();
  expect(
    await messageHolders(page).evaluateAll(
      (holders) =>
        holders.filter(
          (holder) => holder.getAttribute("aria-live") === "assertive",
        ).length,
    ),
    "Message holders with aria-live assertive",
  ).toBe(icons.length);
  expect(await copiedMessages(page), "Copied messages at load").toEqual([]);
  for (const index of sampledTiles) {
    await copyButtons(page).nth(index).click();
    await nextFrames(page);
    expect(
      await copiedMessages(page),
      `Copied messages after a click on ${icons[index].name}`,
    ).toEqual([`${icons[index].name} icon. Copied to clipboard!`]);
  }
}

describe("default variant", () => {
  test("[IC-L01] The polite count region gives the number of icons the filter shows", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectCountAnnounced(page);
  });

  test("[IC-L02] Each copy shows its message in the tile's assertive region and removes the last one", async ({
    page,
    openIcon,
  }) => {
    await openIcon("default");
    await expectCopiesAnnounced(page);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: the count paragraph loses `aria-live`.
   * Expected: the count status check rejects a count that is not a live
   * region.
   */
  test(
    "[IC-L01] A count without aria-live fails the count status check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await countRegion(page).evaluate((region) =>
        region.removeAttribute("aria-live"),
      );
      await expect(expectCountAnnounced(page)).rejects.toThrow(
        /Count region aria-live/,
      );
    },
  );

  /**
   * Scenario: the count's `#icon-count` span loses its id, so the filter
   * cannot write the new number.
   * Expected: the count status check finds the count still at 243.
   */
  test(
    "[IC-L01] A count the filter never updates fails the count status check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await page
        .locator("#icon-count")
        .evaluate((count) => count.removeAttribute("id"));
      await expect(expectCountAnnounced(page)).rejects.toThrow(
        /Count after typing arrow/,
      );
    },
  );

  /**
   * Scenario: the first tile's message holder loses `aria-live`.
   * Expected: the copy status check counts one holder that is not a live
   * region.
   */
  test(
    "[IC-L02] A message holder without aria-live fails the copy status check",
    { tags: ["control"] },
    async ({ page, openIcon }) => {
      await openIcon("default");
      await messageHolders(page)
        .first()
        .evaluate((holder) => holder.removeAttribute("aria-live"));
      await expect(expectCopiesAnnounced(page)).rejects.toThrow(
        /Message holders with aria-live assertive/,
      );
    },
  );
});
