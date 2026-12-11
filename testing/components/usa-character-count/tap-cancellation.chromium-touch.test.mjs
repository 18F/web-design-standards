import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";
import {
  countState,
  input,
  textarea,
  waitForLiveRegions,
} from "#components/usa-character-count/count.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

async function withTouchPage(field, run) {
  await withDevicePage("default", async (page) => {
    const element = page.locator(`#${field.id}`);
    const point = await centerOf(element);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      describe: "id",
    });
    await run({ page, element, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * A trusted touch press on a field that slides off before release
 * types, clears and submits nothing, and the count keeps its allowance.
 */
async function expectTouchPressAndSlideOffChangesNothing(field) {
  await withTouchPage(
    field,
    async ({ page, element, point, touches, touch }) => {
      await waitForLiveRegions(page);
      const before = await countState(page, field);
      const outside = await pointOutside(page, point, `#${field.id}`);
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
      expect(await element.inputValue()).toBe("");
      expect(await countState(page, field)).toEqual(before);
    },
  );
}

describe("default variant", () => {
  test("[CC-T01] A touch press on the input that slides off changes nothing", async () => {
    await expectTouchPressAndSlideOffChangesNothing(input);
  });

  test("[CC-T01] A touch press on the textarea that slides off changes nothing", async () => {
    await expectTouchPressAndSlideOffChangesNothing(textarea);
  });
});
