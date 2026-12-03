import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";
import {
  expectSortedBy,
  rowOrder,
  sortButtonFor,
  sortStates,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** The types table's row order and sort states. */
const typesState = async (page) => ({
  rows: await rowOrder(typesTable(page)),
  sorts: await sortStates(typesTable(page)),
});

/**
 * Opens the sortable story on an emulated Pixel 7, records every touch event
 * with the column of the sort button it lands on and hands `run` the center
 * of the types table's Month sort button and the table's initial state.
 */
async function withTouchPage(run) {
  await withDevicePage("sortable", async (page) => {
    const point = await centerOf(sortButtonFor(typesTable(page), "Month"));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-table__header__button",
      describe: (element) => element.closest("th").textContent.trim(),
    });
    const initial = await typesState(page);
    await run({ page, point, initial, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the Month sort button, then
 * release on it.
 * Expected: the press changes nothing; the release sorts the rows ascending
 * by Month.
 */
async function expectReleaseInsideSorts({
  page,
  point,
  initial,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: "Month",
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(await typesState(page), "Types table state while pressed").toEqual(
    initial,
  );
  await touch("touchEnd");
  await expect
    .poll(() =>
      sortButtonFor(typesTable(page), "Month")
        .locator("xpath=..")
        .getAttribute("aria-sort"),
    )
    .toBe("ascending");
  await expectSortedBy(typesTable(page), "Month", "ascending");
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: "Month",
  });
}

/**
 * Scenario: trusted Chromium touch down on the Month sort button, move
 * outside the table, then release.
 * Expected: the cancelled touch leaves the rows and sort states as they
 * were.
 */
async function expectMoveOutsideCancels({
  page,
  point,
  initial,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  expect(await typesState(page), "Types table state while pressed").toEqual(
    initial,
  );
  const outside = await pointOutside(page, point, ".usa-table");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  expect((await touches.events())[1], "Touch move").toMatchObject({
    type: "touchmove",
    trusted: true,
    count: 1,
    ...outside,
  });
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect((await touches.events())[2], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
  });
  await nextFrames(page);
  expect(await typesState(page), "Types table state after release").toEqual(
    initial,
  );
}

describe("sortable variant", () => {
  test("[TB-T02] A touch press sorts nothing until release on the sort button", async () => {
    await withTouchPage(expectReleaseInsideSorts);
  });

  test("[TB-T02] Moving outside before release cancels the sort", async () => {
    await withTouchPage(expectMoveOutsideCancels);
  });
});
