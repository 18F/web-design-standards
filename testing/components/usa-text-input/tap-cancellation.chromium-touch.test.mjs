import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-text-input/fixture.mjs";
import { activeMatches, isFocused } from "#support/focus.mjs";
import { input, textarea } from "#components/usa-text-input/fields.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** Whether either field of the example has focus. */
const fieldFocused = (page) =>
  activeMatches(page, "#text-input-example :is(.usa-input, .usa-textarea)");

/** Expects both fields to be empty. */
async function expectFieldsEmpty(page, moment) {
  for (const field of [input, textarea])
    expect(
      await page.locator(`#${field.id}`).inputValue(),
      `${field.id} value ${moment}`,
    ).toBe("");
}

/**
 * Opens the default variant with touches recorded on the field, or on its
 * label when `target` is "label", and hands `run` the touch point and a CDP
 * touch driver. `prepare` runs before the touch point is measured.
 */
async function withFieldTouch(field, target, run, prepare = async () => {}) {
  await withDevicePage("default", async (page) => {
    await prepare(page);
    const selector =
      target === "label" ? `label[for="${field.id}"]` : `#${field.id}`;
    const point = await centerOf(page.locator(selector));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: target === "label" ? "label" : undefined,
      describe: target === "label" ? "for" : "id",
    });
    await run({ page, point, selector, touches, touch: await cdpTouch(page) });
  });
}

/**
 * A touch press on the field moves no focus, and release inside the field
 * focuses it without typing anything.
 */
async function expectPressThenReleaseFocuses(field) {
  await withFieldTouch(
    field,
    "field",
    async ({ page, point, touches, touch }) => {
      await touch("touchStart", point);
      await expect
        .poll(() => touches.events())
        .toEqual([
          {
            type: "touchstart",
            trusted: true,
            count: 1,
            target: field.id,
            ...point,
          },
        ]);
      expect(await fieldFocused(page), "A field focused before release").toBe(
        false,
      );
      await touch("touchEnd");
      await expect
        .poll(() => isFocused(page.locator(`#${field.id}`)))
        .toBe(true);
      expect((await touches.events())[1]).toMatchObject({
        type: "touchend",
        trusted: true,
        count: 0,
        target: field.id,
      });
      await expectFieldsEmpty(page, "after release");
    },
  );
}

/**
 * A touch press on the field, or on its label, that slides off before release
 * moves no focus and types nothing.
 */
async function expectSlideOffChangesNothing(field, target, prepare) {
  await withFieldTouch(
    field,
    target,
    async ({ page, point, selector, touches, touch }) => {
      const outside = await pointOutside(page, point, selector);
      await touch("touchStart", point);
      await touch("touchMove", outside);
      await touch("touchEnd");
      await expect
        .poll(async () => (await touches.events()).map(({ type }) => type))
        .toEqual(["touchstart", "touchmove", "touchend"]);
      expect(await touches.events()).toMatchObject([
        { type: "touchstart", trusted: true, count: 1, target: field.id },
        {
          type: "touchmove",
          trusted: true,
          count: 1,
          target: field.id,
          ...outside,
        },
        { type: "touchend", trusted: true, count: 0, target: field.id },
      ]);
      await nextFrames(page);
      expect(
        await fieldFocused(page),
        "A field focused after sliding off",
      ).toBe(false);
      await expectFieldsEmpty(page, "after sliding off");
    },
    prepare,
  );
}

describe("default variant", () => {
  test("[TI-T01] A touch press on the input moves no focus and release inside focuses it", async () => {
    await expectPressThenReleaseFocuses(input);
  });

  test("[TI-T01] A touch press on the input that slides off changes nothing", async () => {
    await expectSlideOffChangesNothing(input, "field");
  });

  test("[TI-T01] A touch press on the input label that slides off changes nothing", async () => {
    await expectSlideOffChangesNothing(input, "label");
  });

  test("[TI-T01] A touch press on the textarea moves no focus and release inside focuses it", async () => {
    await expectPressThenReleaseFocuses(textarea);
  });

  test("[TI-T01] A touch press on the textarea that slides off changes nothing", async () => {
    await expectSlideOffChangesNothing(textarea, "field");
  });

  test("[TI-T01] A touch press on the textarea label that slides off changes nothing", async () => {
    await expectSlideOffChangesNothing(textarea, "label");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the input focuses itself on touch start.
   * Expected: the touch cancellation check rejects the focus left behind
   * after the touch slides off.
   */
  test(
    "[TI-T01] A field that takes focus on touch start fails the touch cancellation check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectSlideOffChangesNothing(input, "field", (page) =>
          page
            .locator(`#${input.id}`)
            .evaluate((element) =>
              element.addEventListener("touchstart", () => element.focus()),
            ),
        ),
      ).rejects.toThrow("A field focused after sliding off");
    },
  );

  /**
   * Scenario: the textarea types "x" on touch start.
   * Expected: the touch cancellation check rejects the text left behind after
   * the touch slides off.
   */
  test(
    "[TI-T01] A field that types on touch start fails the touch cancellation check",
    { tags: ["control"] },
    async () => {
      await expect(
        expectSlideOffChangesNothing(textarea, "field", (page) =>
          page.locator(`#${textarea.id}`).evaluate((element) =>
            element.addEventListener("touchstart", () => {
              element.value = "x";
            }),
          ),
        ),
      ).rejects.toThrow("input-type-textarea value after sliding off");
    },
  );
});
