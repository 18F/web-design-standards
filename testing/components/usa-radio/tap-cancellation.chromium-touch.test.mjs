import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { radioIds } from "#components/usa-radio/example.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies separate
 * trusted touch phases here. This is device emulation, not physical hardware.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const [truthId, douglassId] = radioIds(variant);
    const truth = page.locator(`#${truthId}`);
    const douglass = page.locator(`#${douglassId}`);
    const point = await centerOf(page.locator(`label[for="${douglassId}"]`));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "label",
      describe: "for",
    });
    await run({
      page,
      truth,
      douglass,
      point,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

async function expectReleaseInsideSelects({
  page,
  truth,
  douglass,
  point,
  touches,
  touch,
}) {
  const id = await douglass.getAttribute("id");
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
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
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
  await touch("touchEnd");
  await expect.poll(() => douglass.isChecked()).toBe(true);
  expect(await truth.isChecked()).toBe(false);
  expect(await page.locator('input[type="radio"]:checked').count()).toBe(1);
  await expect.poll(() => touches.count()).toBe(2);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: id,
  });
}

async function expectMoveOutsideCancels({
  page,
  truth,
  douglass,
  point,
  touches,
  touch,
}) {
  const id = await douglass.getAttribute("id");
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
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
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect((await touches.events())[2]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: id,
  });
  await nextFrames(page);
  expect(await truth.isChecked()).toBe(true);
  expect(await douglass.isChecked()).toBe(false);
  expect(await page.locator('input[type="radio"]:checked').count()).toBe(1);
}

describe("default variant", () => {
  test("[RB-T03] Press leaves the radio unselected and release inside selects it exclusively", async () => {
    await withTouchPage("default", expectReleaseInsideSelects);
  });

  test("[RB-T03] Moving off the label before release cancels selection", async () => {
    await withTouchPage("default", expectMoveOutsideCancels);
  });
});

describe("tile variant", () => {
  test("[RB-T03] Press leaves the radio unselected and release inside selects it exclusively", async () => {
    await withTouchPage("tile", expectReleaseInsideSelects);
  });

  test("[RB-T03] Moving off the label before release cancels selection", async () => {
    await withTouchPage("tile", expectMoveOutsideCancels);
  });
});
