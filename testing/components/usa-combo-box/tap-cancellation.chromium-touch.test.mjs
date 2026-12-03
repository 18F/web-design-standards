import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-combo-box/fixture.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

const state = (page) =>
  page.evaluate(() => {
    const input = document.querySelector("[role=combobox]");
    return {
      value: document.querySelector("select").value,
      text: input.value,
      expanded: input.getAttribute("aria-expanded"),
    };
  });
const toggleOf = (page) =>
  page.getByRole("button", { name: "Toggle the dropdown list" });

/**
 * Prepares `target` (dropdown, option or clear), presses its center, runs
 * `between` while the finger is down, ends the touch with `endType` and
 * returns the state before the press and after the release.
 */
async function touchTarget(variant, target, { between, endType }) {
  return withDevicePage(variant, async (page) => {
    let locator = toggleOf(page);
    if (target !== "dropdown") {
      await toggleOf(page).tap();
      if (target === "option")
        locator = page.getByRole("option", { name: "Yuzu", exact: true });
      else {
        await page
          .getByRole("option", { name: "Blackberry", exact: true })
          .tap();
        locator = page.getByRole("button", {
          name: "Clear the select contents",
        });
      }
    }
    const point = await centerOf(locator);
    const before = await state(page);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend", "touchcancel"],
    });
    const touch = await cdpTouch(page);
    await touch("touchStart", point);
    await expect
      .poll(() => touches.events())
      .toEqual([{ type: "touchstart", trusted: true, count: 1, ...point }]);
    expect(await state(page), "Press alone must not activate").toEqual(before);
    await between?.({ page, touch, point, before, touches });
    await touch(endType);
    await expect
      .poll(async () => (await touches.events()).at(-1))
      .toMatchObject({ type: endType.toLowerCase(), trusted: true, count: 0 });
    // Lets the release-generated click dispatch before reading state.
    await nextFrames(page);
    return { before, after: await state(page) };
  });
}

async function moveOutside({ page, touch, point, before, touches }) {
  const outside = await pointOutside(page, point, ".usa-combo-box");
  await touch("touchMove", outside);
  await expect
    .poll(async () =>
      (await touches.events()).some(
        (event) => event.type === "touchmove" && event.trusted,
      ),
    )
    .toBe(true);
  expect(await state(page)).toEqual(before);
}

async function expectReleaseActivates(variant) {
  const release = { endType: "touchEnd" };
  const dropdown = await touchTarget(variant, "dropdown", release);
  expect(dropdown.before.expanded).toBe("false");
  expect(dropdown.after).toEqual({ ...dropdown.before, expanded: "true" });
  const option = await touchTarget(variant, "option", release);
  expect(option.after).toEqual({
    value: "yuzu",
    text: "Yuzu",
    expanded: "false",
  });
  const clear = await touchTarget(variant, "clear", release);
  expect(clear.after).toEqual({
    value: "",
    text: "",
    expanded: clear.before.expanded,
  });
}

async function expectNothingActivates(variant, gesture) {
  for (const target of ["dropdown", "option", "clear"]) {
    const { before, after } = await touchTarget(variant, target, gesture);
    expect(after, `State after the ${target} gesture`).toEqual(before);
  }
}

const moveThenRelease = { between: moveOutside, endType: "touchEnd" };
const cancel = { endType: "touchCancel" };

describe("default variant", () => {
  test("[CX-T03] Releasing on the toggle, an option or the clear button activates it only on release", async () => {
    await expectReleaseActivates("default");
  });

  test("[CX-T03] Moving outside before release activates none of the toggle, an option or the clear button", async () => {
    await expectNothingActivates("default", moveThenRelease);
  });

  test("[CX-T03] A cancelled touch activates none of the toggle, an option or the clear button", async () => {
    await expectNothingActivates("default", cancel);
  });
});

describe("preset configuration", () => {
  test("[CX-T03] Releasing on the toggle, an option or the clear button activates it only on release", async () => {
    await expectReleaseActivates("preset");
  });

  test("[CX-T03] Moving outside before release activates none of the toggle, an option or the clear button", async () => {
    await expectNothingActivates("preset", moveThenRelease);
  });

  test("[CX-T03] A cancelled touch activates none of the toggle, an option or the clear button", async () => {
    await expectNothingActivates("preset", cancel);
  });
});
