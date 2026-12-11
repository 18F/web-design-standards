import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-form/fixture.mjs";
import {
  addressFields,
  fillFields,
  forms,
  submitButton,
  toggleButton,
  toggleState,
} from "#components/usa-form/form.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Touches down at the center of `button`, which `check` inspects while the
 * finger is down, then releases on the button or, with `moveOff`, first
 * moves to the page's left edge, off the button, and releases there. The
 * touch phases reach the button trusted, one finger at a time.
 */
async function touchAndRelease(page, button, moveOff, check) {
  const point = await centerOf(button);
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: "button",
    describe: (element) => element.textContent.trim(),
  });
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  await check();
  const phases = [
    {
      type: "touchstart",
      trusted: true,
      count: 1,
      target: (await button.textContent()).trim(),
    },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, "button");
    await touch("touchMove", outside);
    phases.push({ type: "touchmove", trusted: true, count: 1, ...outside });
  }
  await touch("touchEnd");
  phases.push({ type: "touchend", trusted: true, count: 0 });
  await expect.poll(() => touches.count()).toBe(phases.length);
  expect(await touches.events(), "Touch phases").toMatchObject(phases);
  await nextFrames(page);
}

/**
 * Scenario: touch down on the show password button, then release on it, or
 * first move off it and release at the page's left edge.
 * Expected: every controlled password stays masked while the finger is
 * down; release on the button shows them and names the hide action; release
 * after moving off leaves them masked.
 */
async function expectToggleReleaseDecides(page, variant, moveOff) {
  const { toggle } = forms[variant];
  const masked = toggle.controls.map(() => "password");
  await touchAndRelease(page, toggleButton(page), moveOff, async () =>
    expect((await toggleState(page)).types, "Fields while touched").toEqual(
      masked,
    ),
  );
  const { text, types } = await toggleState(page);
  expect(
    { text, types },
    `Button and fields after release ${moveOff ? "off" : "on"} the button`,
  ).toEqual(
    moveOff
      ? { text: toggle.show, types: masked }
      : { text: toggle.hide, types: toggle.controls.map(() => "text") },
  );
}

/**
 * Scenario: enter a complete address, touch down on Continue, then release
 * on it, or first move off it and release at the page's left edge.
 * Expected: nothing is submitted and no error shows while the finger is
 * down; release on Continue saves the address once; release after moving
 * off saves nothing and shows no error.
 */
async function expectContinueReleaseDecides(page, moveOff) {
  await fillFields(page, addressFields);
  const submissions = () => page.evaluate(() => window.submissions.length);
  const shownErrors = () =>
    page.locator("#form-example .usa-error-message:visible").count();
  await touchAndRelease(page, submitButton(page), moveOff, async () => {
    expect(await submissions(), "Submissions while touched").toBe(0);
    expect(await shownErrors(), "Errors while touched").toBe(0);
  });
  expect(
    await submissions(),
    `Submissions after release ${moveOff ? "off" : "on"} Continue`,
  ).toBe(moveOff ? 0 : 1);
  expect(await shownErrors(), "Errors after the release").toBe(0);
}

describe("reset password variant", () => {
  test("[FM-T01] A touch press keeps both passwords masked until release on the show password button", async () => {
    await withDevicePage("reset-password", (page) =>
      expectToggleReleaseDecides(page, "reset-password", false),
    );
  });

  test("[FM-T01] Moving off the show password button before release keeps both passwords masked", async () => {
    await withDevicePage("reset-password", (page) =>
      expectToggleReleaseDecides(page, "reset-password", true),
    );
  });
});

describe("sign in variant", () => {
  test("[FM-T01] A touch press keeps the password masked until release on the show password button", async () => {
    await withDevicePage("sign-in", (page) =>
      expectToggleReleaseDecides(page, "sign-in", false),
    );
  });

  test("[FM-T01] Moving off the show password button before release keeps the password masked", async () => {
    await withDevicePage("sign-in", (page) =>
      expectToggleReleaseDecides(page, "sign-in", true),
    );
  });
});

describe("consumer validation example", () => {
  test("[FM-T01] A touch press on Continue saves nothing until release on the button", async () => {
    await withDevicePage("validation", (page) =>
      expectContinueReleaseDecides(page, false),
    );
  });

  test("[FM-T01] Moving off Continue before release saves nothing and shows no error", async () => {
    await withDevicePage("validation", (page) =>
      expectContinueReleaseDecides(page, true),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the sign-in show password button also
   * unmasks the password as soon as a touch starts on it.
   * Expected: the release check rejects the password shown while the finger
   * is down.
   */
  test(
    "[FM-T01] A show password button that acts on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("sign-in", async (page) => {
        await toggleButton(page).evaluate((button) =>
          button.addEventListener("touchstart", () => {
            document.getElementById("password-sign-in").type = "text";
          }),
        );
        await expect(
          expectToggleReleaseDecides(page, "sign-in", true),
        ).rejects.toThrow("Fields while touched");
      });
    },
  );

  /**
   * Scenario: on an emulated phone, Continue submits its form as soon as a
   * touch starts on it.
   * Expected: the release check rejects the address saved while the finger
   * is down.
   */
  test(
    "[FM-T01] A Continue button that submits on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("validation", async (page) => {
        await submitButton(page).evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectContinueReleaseDecides(page, true)).rejects.toThrow(
          "Submissions while touched",
        );
      });
    },
  );
});
