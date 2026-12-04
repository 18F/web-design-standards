import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies separate
 * trusted touch phases here. This is device emulation, not physical hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const input = page.locator('input[value="frederick-douglass"]');
    const label = page.locator(
      `label[for="${await input.getAttribute("id")}"]`,
    );
    const point = await centerOf(label);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "label",
      describe: "for",
    });
    await run({ page, input, point, touches, touch: await cdpTouch(page) });
  });
}

const isCheckedByValue = (page, value) =>
  page.locator(`input[value="${value}"]`).isChecked();
describe("default variant", () => {
  test("[CB-T01] Press leaves the checkbox unchecked and release inside toggles it", async () => {
    await withTouchPage(
      "default",
      async ({ page, input, point, touches, touch }) => {
        const id = await input.getAttribute("id");
        expect(await input.isChecked()).toBe(false);
        await touch("touchStart", point);
        await expect
          .poll(() => touches.events())
          .toEqual([
            {
              type: "touchstart",
              trusted: true,
              count: 1,
              target: id,
              ...point,
            },
          ]);
        expect(await input.isChecked()).toBe(false);
        await touch("touchEnd");
        await expect.poll(() => input.isChecked()).toBe(true);
        await expect.poll(() => touches.count()).toBe(2);
        expect((await touches.events())[1]).toMatchObject({
          type: "touchend",
          trusted: true,
          count: 0,
          target: id,
        });
        expect(await isCheckedByValue(page, "sojourner-truth")).toBe(true);
        expect(await isCheckedByValue(page, "booker-t-washington")).toBe(false);
      },
    );
  });

  test("[CB-T02] Moving off the label before release cancels activation", async () => {
    await withTouchPage(
      "default",
      async ({ page, input, point, touches, touch }) => {
        const id = await input.getAttribute("id");
        expect(await input.isChecked()).toBe(false);
        await touch("touchStart", point);
        await expect.poll(() => touches.count()).toBe(1);
        expect(await input.isChecked()).toBe(false);
        const outside = await pointOutside(page, point, "label");
        await touch("touchMove", outside);
        await expect.poll(() => touches.count()).toBe(2);
        const events = await touches.events();
        expect(events[0]).toMatchObject({
          type: "touchstart",
          trusted: true,
          count: 1,
          target: id,
        });
        expect(events[1]).toMatchObject({
          type: "touchmove",
          trusted: true,
          count: 1,
          x: outside.x,
          y: outside.y,
        });
        expect(await input.isChecked()).toBe(false);
        await touch("touchEnd");
        await expect.poll(() => touches.count()).toBe(3);
        expect((await touches.events())[2]).toMatchObject({
          type: "touchend",
          trusted: true,
          count: 0,
          target: id,
        });
        await nextFrames(page);
        expect(await input.isChecked()).toBe(false);
      },
    );
  });
});

describe("tile variant", () => {
  test("[CB-T01] Press leaves the checkbox unchecked and release inside toggles it", async () => {
    await withTouchPage(
      "tile",
      async ({ page, input, point, touches, touch }) => {
        const id = await input.getAttribute("id");
        expect(await input.isChecked()).toBe(false);
        await touch("touchStart", point);
        await expect
          .poll(() => touches.events())
          .toEqual([
            {
              type: "touchstart",
              trusted: true,
              count: 1,
              target: id,
              ...point,
            },
          ]);
        expect(await input.isChecked()).toBe(false);
        await touch("touchEnd");
        await expect.poll(() => input.isChecked()).toBe(true);
        await expect.poll(() => touches.count()).toBe(2);
        expect((await touches.events())[1]).toMatchObject({
          type: "touchend",
          trusted: true,
          count: 0,
          target: id,
        });
        expect(await isCheckedByValue(page, "sojourner-truth")).toBe(true);
        expect(await isCheckedByValue(page, "booker-t-washington")).toBe(false);
      },
    );
  });

  test("[CB-T02] Moving off the label before release cancels activation", async () => {
    await withTouchPage(
      "tile",
      async ({ page, input, point, touches, touch }) => {
        const id = await input.getAttribute("id");
        expect(await input.isChecked()).toBe(false);
        await touch("touchStart", point);
        await expect.poll(() => touches.count()).toBe(1);
        expect(await input.isChecked()).toBe(false);
        const outside = await pointOutside(page, point, "label");
        await touch("touchMove", outside);
        await expect.poll(() => touches.count()).toBe(2);
        const events = await touches.events();
        expect(events[0]).toMatchObject({
          type: "touchstart",
          trusted: true,
          count: 1,
          target: id,
        });
        expect(events[1]).toMatchObject({
          type: "touchmove",
          trusted: true,
          count: 1,
          x: outside.x,
          y: outside.y,
        });
        expect(await input.isChecked()).toBe(false);
        await touch("touchEnd");
        await expect.poll(() => touches.count()).toBe(3);
        expect((await touches.events())[2]).toMatchObject({
          type: "touchend",
          trusted: true,
          count: 0,
          target: id,
        });
        await nextFrames(page);
        expect(await input.isChecked()).toBe(false);
      },
    );
  });
});
