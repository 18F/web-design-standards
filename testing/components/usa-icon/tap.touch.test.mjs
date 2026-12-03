import { describe, expect, test } from "vitest";
import { isFocused } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import {
  galleryIcons,
  startFixtureServer,
} from "#components/usa-icon/fixture.mjs";
import {
  copiedMessages,
  copyButtons,
  filterField,
} from "#components/usa-icon/gallery.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: trusted single-finger taps on the filter field, then the first
 * copy button, then the third.
 * Expected: the tap on the field focuses it and copies nothing; each tap on
 * a copy button shows the copied message in its own tile only.
 */
async function expectTapsFocusAndCopy(page) {
  const icons = await galleryIcons();
  const touches = await recordTouches(page, {
    within: "input, .icon-example",
    describe: (element) =>
      element.id ? `#${element.id}` : element.getAttribute("aria-label"),
  });
  await filterField(page).tap();
  expect(
    await isFocused(filterField(page)),
    "The filter field must have focus after the tap",
  ).toBe(true);
  expect(
    await copiedMessages(page),
    "Copied messages after the tap on the filter field",
  ).toEqual([]);
  const tapped = [0, 2];
  for (const index of tapped) {
    const tile = `${icons[index].name} icon.`;
    await copyButtons(page).nth(index).tap();
    await nextFrames(page);
    expect(
      await copiedMessages(page),
      `Copied messages after the tap on ${icons[index].name}`,
    ).toEqual([`${tile} Copied to clipboard!`]);
  }
  expect(await touches.events(), "Touch starts").toMatchObject(
    [
      "#icon-filter",
      ...tapped.map((index) => `${icons[index].name} icon.`),
    ].map((target) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target,
    })),
  );
}

describe("default variant", () => {
  test("[IC-T01] A tap focuses the filter and a tap on a copy button shows the message in its tile", async () => {
    await withDevicePage("default", expectTapsFocusAndCopy);
  });
});

describe("negative controls", () => {
  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   * Scenario: on an emulated phone, the first copy button cancels every
   * touch that starts on it, so a tap never becomes a click.
   * Expected: the tap check finds no copied message after the tap.
   */
  test(
    "[IC-T01] A copy button that cancels its touches fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await copyButtons(page)
          .first()
          .evaluate((button) =>
            button.addEventListener(
              "touchstart",
              (event) => event.preventDefault(),
              { passive: false },
            ),
          );
        await expect(expectTapsFocusAndCopy(page)).rejects.toThrow(
          /Copied messages after the tap on accessibility_new/,
        );
      });
    },
  );
});
