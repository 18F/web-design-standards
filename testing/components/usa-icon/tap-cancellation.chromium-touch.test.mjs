import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import {
  galleryIcons,
  startFixtureServer,
} from "#components/usa-icon/fixture.mjs";
import { copiedMessages, copyButtons } from "#components/usa-icon/gallery.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: touch down on the first copy button, then release on it, or
 * first move to the page's left edge, off every tile, and release there.
 * Expected: the press alone copies nothing; release on the button shows the
 * copied message in its tile; release after moving off copies nothing.
 */
async function expectReleaseDecides(page, moveOff) {
  const [first] = await galleryIcons();
  const point = await centerOf(copyButtons(page).first());
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: ".icon-example",
    describe: "aria-label",
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  expect(await copiedMessages(page), "Copied messages while touched").toEqual(
    [],
  );
  const phases = [
    {
      type: "touchstart",
      trusted: true,
      count: 1,
      target: `${first.name} icon.`,
    },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, ".icon-example");
    await touch("touchMove", outside);
    phases.push({ type: "touchmove", trusted: true, count: 1, ...outside });
  }
  await touch("touchEnd");
  phases.push({ type: "touchend", trusted: true, count: 0 });
  await expect.poll(() => touches.count()).toBe(phases.length);
  expect(await touches.events(), "Touch phases").toMatchObject(phases);
  await nextFrames(page);
  expect(
    await copiedMessages(page),
    `Copied messages after release ${moveOff ? "off" : "on"} the button`,
  ).toEqual(moveOff ? [] : [`${first.name} icon. Copied to clipboard!`]);
}

describe("default variant", () => {
  test("[IC-T02] A touch press copies nothing until release on the copy button", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, false),
    );
  });

  test("[IC-T02] Moving off the copy button before release cancels the copy", async () => {
    await withDevicePage("default", (page) => expectReleaseDecides(page, true));
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: on an emulated phone, the first copy button copies its icon as
   * soon as a touch starts on it.
   * Expected: the release check rejects the message shown while the finger
   * is down.
   */
  test(
    "[IC-T02] A copy button that copies on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await copyButtons(page)
          .first()
          .evaluate((button) =>
            button.addEventListener(
              "touchstart",
              () => window.copyHTML(button),
              { once: true },
            ),
          );
        await expect(expectReleaseDecides(page, true)).rejects.toThrow(
          /Copied messages while touched/,
        );
      });
    },
  );
});
