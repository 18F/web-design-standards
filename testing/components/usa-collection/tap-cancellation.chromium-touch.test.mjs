import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";
import {
  activations,
  layouts,
  links,
  splitTitleLines,
  titleLines,
} from "#components/usa-collection/collection.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * The touched titles on Pixel 7: the default story's third title wraps onto
 * several lines, and the only-headers story's second fits on one.
 */
const wrappedTitle = { variant: "default", index: 2, wrapped: true };
const oneLineTitle = { variant: "only-headers", index: 1, wrapped: false };

/**
 * Opens the variant on Pixel 7, checks that title link `index` wraps onto
 * several lines or, without `wrapped`, shows one line, and hands `run` its
 * title and position, the center of its first line, which hits it, and CDP
 * touch input. The first line is touched because a wrapped title's box can
 * have its center beside its shorter last line.
 */
async function withTouchPage({ variant, index, wrapped }, run) {
  await withDevicePage(variant, async (page) => {
    await splitTitleLines(page);
    const lines = await titleLines(page, index).count();
    if (wrapped)
      expect(lines, `Lines of title link ${index + 1}`).toBeGreaterThan(1);
    else expect(lines, `Lines of title link ${index + 1}`).toBe(1);
    const point = await centerOf(titleLines(page, index).first());
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: links,
      describe: "text",
    });
    const { title } = layouts[variant][index];
    await run({
      page,
      index,
      title,
      point,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

/**
 * Scenario: trusted Chromium touch down on the title link, then release
 * inside.
 * Expected: nothing happens on the down event; release activates it once.
 */
async function expectReleaseInsideActivates({
  page,
  index,
  title,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      { type: "touchstart", trusted: true, count: 1, target: title, ...point },
    ]);
  await nextFrames(page);
  expect(
    await activations(page),
    `Touching "${title}" must not activate it`,
  ).toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => activations(page)).toEqual([index]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: title,
  });
  await nextFrames(page);
  expect(
    await activations(page),
    `Releasing on "${title}" must activate it once`,
  ).toEqual([index]);
}

/**
 * Scenario: trusted Chromium touch down on the title link, move to the page
 * edge, then release there.
 * Expected: nothing is activated.
 */
async function expectMoveOutsideCancels({
  page,
  title,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  const outside = await pointOutside(page, point, "a, button");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: title },
    { type: "touchmove", trusted: true, count: 1, target: title, ...outside },
    { type: "touchend", trusted: true, count: 0, target: title },
  ]);
  await nextFrames(page);
  expect(
    await activations(page),
    `Releasing off "${title}" must not activate it`,
  ).toEqual([]);
}

/**
 * A consumer script that activates the title link a touch starts on: on the
 * touch itself with `on: "touchstart"`, or on release wherever the finger is
 * with `on: "touchend"`.
 */
async function activateTitleOnTouch(page, on) {
  await page.evaluate((type) => {
    const all = () => [
      ...document.querySelectorAll(".usa-collection__heading a"),
    ];
    let started = -1;
    document.addEventListener(
      "touchstart",
      (event) => {
        started = all().indexOf(
          event.target.closest(".usa-collection__heading a"),
        );
        if (type === "touchstart" && started >= 0)
          window.collectionClicks.push(started);
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "touchend",
      () => {
        if (type === "touchend" && started >= 0)
          window.collectionClicks.push(started);
      },
      { capture: true, passive: true },
    );
  }, on);
}

describe("default variant", () => {
  test("[CL-T02] Touch down does nothing and release inside activates a wrapped title link once", async () => {
    await withTouchPage(wrappedTitle, expectReleaseInsideActivates);
  });

  test("[CL-T02] Moving outside before release cancels a wrapped title link", async () => {
    await withTouchPage(wrappedTitle, expectMoveOutsideCancels);
  });
});

describe("only-headers variant", () => {
  test("[CL-T02] Touch down does nothing and release inside activates a one-line title link once", async () => {
    await withTouchPage(oneLineTitle, expectReleaseInsideActivates);
  });

  test("[CL-T02] Moving outside before release cancels a one-line title link", async () => {
    await withTouchPage(oneLineTitle, expectMoveOutsideCancels);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a consumer script activates a title link as soon as a finger
   * touches it, then the release check runs.
   * Expected: the check rejects the activation on touch down.
   */
  test("[CL-T02] A title link that activates on touch down fails the release check", async () => {
    await withTouchPage(wrappedTitle, async (context) => {
      await activateTitleOnTouch(context.page, "touchstart");
      await expect(expectReleaseInsideActivates(context)).rejects.toThrow(
        'Touching "September 2020 updates show progress on cross-agency and agency priority goals" must not activate it',
      );
    });
  });

  /**
   * Scenario: a consumer script activates the title link a touch started on
   * when the finger lifts, wherever it is, then the cancellation check runs.
   * Expected: the check rejects the activation after the finger moved off.
   */
  test("[CL-T02] A title link that activates on release anywhere fails the cancellation check", async () => {
    await withTouchPage(oneLineTitle, async (context) => {
      await activateTitleOnTouch(context.page, "touchend");
      await expect(expectMoveOutsideCancels(context)).rejects.toThrow(
        'Releasing off "The USWDS maturity model" must not activate it',
      );
    });
  });
});
