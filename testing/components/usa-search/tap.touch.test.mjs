import { describe, expect, test } from "vitest";
import { isFocused } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";
import {
  expectSubmissions,
  field,
  submit,
  typeQuery,
} from "#components/usa-search/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. Both
 * devices are narrower than mobile-lg (480px), so the button shows its icon.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: a trusted single-finger tap on the field, a typed query, then a
 * tap on the button.
 * Expected: the first tap focuses the field and submits nothing; the second
 * submits the query once.
 */
async function expectTapsFocusAndSubmit(page) {
  const touches = await recordTouches(page, {
    within: "input, button",
    describe: (element) => element.tagName.toLowerCase(),
  });
  await field(page).tap();
  expect(
    await isFocused(field(page)),
    "The field must have focus after the tap",
  ).toBe(true);
  const entries = await typeQuery(page);
  await expectSubmissions(page, [], "Submissions after the tap on the field");
  await submit(page).tap();
  await nextFrames(page);
  await expectSubmissions(
    page,
    [entries],
    "Submissions after the tap on the button",
  );
  expect(
    (await touches.events()).map(({ type, count, trusted, target }) => ({
      type,
      count,
      trusted,
      target,
    })),
    "Touch starts",
  ).toEqual([
    { type: "touchstart", count: 1, trusted: true, target: "input" },
    { type: "touchstart", count: 1, trusted: true, target: "button" },
  ]);
}

describe("default variant", () => {
  test("[SR-T01] A tap focuses the field and a tap on the button submits the query once", async () => {
    await withDevicePage("default", expectTapsFocusAndSubmit);
  });
});

describe("big variant", () => {
  test("[SR-T01] A tap focuses the field and a tap on the button submits the query once", async () => {
    await withDevicePage("big", expectTapsFocusAndSubmit);
  });
});

describe("small variant", () => {
  test("[SR-T01] A tap focuses the field and a tap on the button submits the query once", async () => {
    await withDevicePage("small", expectTapsFocusAndSubmit);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the button also submits its form when a
   * touch starts on it.
   * Expected: the tap check rejects the second submission from one tap.
   */
  test(
    "[SR-T01] A button that submits on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await submit(page).evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectTapsFocusAndSubmit(page)).rejects.toThrow(
          /Submissions after the tap on the button/,
        );
      });
    },
  );
});
