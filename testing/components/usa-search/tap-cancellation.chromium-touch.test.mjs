import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";
import {
  expectSubmissions,
  submit,
  typeQuery,
} from "#components/usa-search/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation, 412px wide, shows the button's
 * icon; it is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: type a query, touch down on the button, then release on it, or
 * first move to the page's left edge, off the form, and release there.
 * Expected: the press alone submits nothing; release on the button submits
 * the query once; release after moving off submits nothing.
 */
async function expectReleaseDecides(page, moveOff) {
  const entries = await typeQuery(page);
  const point = await centerOf(submit(page));
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: "button",
    describe: (element) => element.tagName.toLowerCase(),
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  await expectSubmissions(page, [], "Submissions while touched");
  const phases = [
    { type: "touchstart", trusted: true, count: 1, target: "button" },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, ".usa-search");
    await touch("touchMove", outside);
    phases.push({ type: "touchmove", trusted: true, count: 1, ...outside });
  }
  await touch("touchEnd");
  phases.push({ type: "touchend", trusted: true, count: 0 });
  await expect.poll(() => touches.count()).toBe(phases.length);
  expect(await touches.events(), "Touch phases").toMatchObject(phases);
  await nextFrames(page);
  await expectSubmissions(
    page,
    moveOff ? [] : [entries],
    `Submissions after release ${moveOff ? "off" : "on"} the button`,
  );
}

describe("default variant", () => {
  test("[SR-T02] A touch press submits nothing until release on the button", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, false),
    );
  });

  test("[SR-T02] Moving off the button before release cancels the submission", async () => {
    await withDevicePage("default", (page) => expectReleaseDecides(page, true));
  });
});

describe("big variant", () => {
  test("[SR-T02] A touch press submits nothing until release on the button", async () => {
    await withDevicePage("big", (page) => expectReleaseDecides(page, false));
  });

  test("[SR-T02] Moving off the button before release cancels the submission", async () => {
    await withDevicePage("big", (page) => expectReleaseDecides(page, true));
  });
});

describe("small variant", () => {
  test("[SR-T02] A touch press submits nothing until release on the button", async () => {
    await withDevicePage("small", (page) => expectReleaseDecides(page, false));
  });

  test("[SR-T02] Moving off the button before release cancels the submission", async () => {
    await withDevicePage("small", (page) => expectReleaseDecides(page, true));
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the button submits its form as soon as a
   * touch starts on it.
   * Expected: the release check rejects the submission made while the finger
   * is down.
   */
  test(
    "[SR-T02] A button that submits on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await submit(page).evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectReleaseDecides(page, true)).rejects.toThrow(
          /Submissions while touched/,
        );
      });
    },
  );
});
