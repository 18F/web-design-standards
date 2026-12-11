import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";
import {
  code,
  comment,
  expectSubmissions,
  fieldLocator,
  submitButton,
} from "#components/usa-validation/validation.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: fill the field with the value that meets every requirement, touch
 * down on the submit button, then release on it, or first move to the page's
 * left edge, off the form, and release there.
 * Expected: the press alone submits nothing; release on the button submits
 * the value once; release after moving off submits nothing.
 */
async function expectReleaseDecides(page, field, moveOff) {
  await fieldLocator(page, field).fill(field.met);
  const point = await centerOf(submitButton(page));
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: "input",
    describe: "type",
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  await expectSubmissions(page, [], "Submissions while touched");
  const phases = [
    { type: "touchstart", trusted: true, count: 1, target: "submit" },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, ".usa-form");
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
    moveOff ? [] : [[[field.id, field.met]]],
    `Submissions after release ${moveOff ? "off" : "on"} the button`,
  );
}

describe("default variant", () => {
  test("[VL-T02] A touch press submits nothing until release on the button", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, code, false),
    );
  });

  test("[VL-T02] Moving off the button before release cancels the submission", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, code, true),
    );
  });
});

describe("textarea variant", () => {
  test("[VL-T02] A touch press submits nothing until release on the button", async () => {
    await withDevicePage("textarea", (page) =>
      expectReleaseDecides(page, comment, false),
    );
  });

  test("[VL-T02] Moving off the button before release cancels the submission", async () => {
    await withDevicePage("textarea", (page) =>
      expectReleaseDecides(page, comment, true),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the code form's submit button submits its
   * form as soon as a touch starts on it.
   * Expected: the release check rejects the submission made while the finger
   * is down.
   */
  test(
    "[VL-T02] A button that submits on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await submitButton(page).evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectReleaseDecides(page, code, true)).rejects.toThrow(
          "Submissions while touched",
        );
      });
    },
  );
});
