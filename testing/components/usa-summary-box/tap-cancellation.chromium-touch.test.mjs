import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";
import {
  clicks,
  labels,
  links,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: touch down on the "find shelter" link, then release on it, or
 * first move to the page's left edge, off every link, and release there.
 * Expected: the press alone activates nothing; release on the link activates
 * it once; release after moving off activates nothing.
 */
async function expectReleaseDecides(page, moveOff) {
  const link = page.locator(links).first();
  const point = await centerOf(link);
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: links,
    describe: "text",
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  expect(await clicks(page), "Activations while touched").toEqual([]);
  const phases = [
    { type: "touchstart", trusted: true, count: 1, target: labels[0] },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, "a, button");
    await touch("touchMove", outside);
    phases.push({
      type: "touchmove",
      trusted: true,
      count: 1,
      target: labels[0],
      ...outside,
    });
  }
  await touch("touchEnd");
  phases.push({ type: "touchend", trusted: true, count: 0, target: labels[0] });
  await expect.poll(() => touches.count()).toBe(phases.length);
  expect(await touches.events(), "Touch phases").toMatchObject(phases);
  await nextFrames(page);
  expect(
    await clicks(page),
    `Activations after release ${moveOff ? "off" : "on"} the link`,
  ).toEqual(moveOff ? [] : [0]);
}

describe("default variant", () => {
  test("[SB-T02] A touch press activates nothing until release on the link", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, false),
    );
  });

  test("[SB-T02] Moving off the link before release cancels the activation", async () => {
    await withDevicePage("default", (page) => expectReleaseDecides(page, true));
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the "find shelter" link activates as soon
   * as a touch starts on it.
   * Expected: the release check rejects the activation made while the finger
   * is down.
   */
  test(
    "[SB-T02] A link that activates on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .locator(links)
          .first()
          .evaluate((link) =>
            link.addEventListener("touchstart", () =>
              window.summaryBoxClicks.push(0),
            ),
          );
        await expect(expectReleaseDecides(page, true)).rejects.toThrow(
          /Activations while touched/,
        );
      });
    },
  );
});
