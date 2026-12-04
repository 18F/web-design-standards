import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import {
  fieldLocator,
  fileState,
  preparePage,
  single,
} from "#components/usa-file-input/files.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer, preparePage });

/**
 * Opens the default variant on the emulated phone and hands `run` the input's
 * center point, a recorder of touches on it, every file chooser opened from
 * now on and CDP touch input.
 */
async function withTouchPage(run) {
  await withDevicePage("default", async (page) => {
    await page.locator(".usa-file-input[data-enhanced]").waitFor();
    const point = await centerOf(fieldLocator(page, single));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      describe: "id",
    });
    const choosers = [];
    page.on("filechooser", (chooser) => choosers.push(chooser));
    await run({ page, point, touches, choosers, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted touch down on the input, then release inside.
 * Expected: the down event opens nothing; the release opens the file chooser
 * once.
 */
async function expectReleaseInsideOpensChooser({
  page,
  point,
  touches,
  choosers,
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
        target: single.id,
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(choosers, "File choosers opened after the touch down").toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => choosers.length).toBe(1);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: single.id,
  });
  await nextFrames(page);
  expect(choosers).toHaveLength(1);
}

/**
 * Scenario: trusted touch down on the input, move to the page edge, then
 * release there.
 * Expected: no file chooser opens and nothing is selected.
 */
async function expectSlideOffOpensNothing({
  page,
  point,
  touches,
  choosers,
  touch,
}) {
  const before = await fileState(page, single);
  const outside = await pointOutside(page, point, `#${single.id}`);
  await touch("touchStart", point);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect
    .poll(async () => (await touches.events()).map(({ type }) => type))
    .toEqual(["touchstart", "touchmove", "touchend"]);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: single.id },
    {
      type: "touchmove",
      trusted: true,
      count: 1,
      target: single.id,
      ...outside,
    },
    { type: "touchend", trusted: true, count: 0, target: single.id },
  ]);
  await nextFrames(page);
  expect(choosers, "File choosers opened after sliding off").toEqual([]);
  expect(await fileState(page, single)).toEqual(before);
}

describe("default variant", () => {
  test("[FI-T01] Touch down opens nothing and release inside opens the file chooser once", async () => {
    await withTouchPage(expectReleaseInsideOpensChooser);
  });

  test("[FI-T01] A touch press on the input that slides off opens nothing", async () => {
    await withTouchPage(expectSlideOffOpensNothing);
  });
});
