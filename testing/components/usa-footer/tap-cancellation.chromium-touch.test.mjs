import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-footer/fixture.mjs";
import {
  expectSectionState,
  resizeFooter,
  sectionButtons,
  signupButton,
  signupField,
} from "#components/usa-footer/footer.mjs";
import { submissions, validEmail } from "#components/usa-footer/signup.mjs";

// Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
// trusted touch phases. Pixel 7 emulation, 412px wide, shows the mobile
// footer; it is not physical-device evidence.
const withDevicePage = useDeviceBrowser({ startFixtureServer });

// The footer's navigation links and section buttons span the viewport below
// 480px, so a touch leaves one by moving down onto the agency name, which
// holds no control. The page starts at the top, so moving down scrolls
// nothing.
const agencyName = ".usa-footer__logo-heading";
const ontoAgencyName = (page) =>
  centerOf(page.locator(agencyName), { scroll: false });

// The page scrolls down to the Sign up button, so a touch leaves it by moving
// left to the viewport's edge, off the form; the page cannot scroll sideways.
// The address is typed first, so a release submits a valid sign-up.
const signupTouch = {
  prepare: (page) => page.locator(signupField).fill(validEmail),
  leave: (page, point) => pointOutside(page, point, ".usa-sign-up"),
};

/**
 * Opens the variant on Pixel 7, runs `prepare`, and hands `run` the touch
 * target, the center point that hits it, the point `leave` gives (on the
 * agency name by default), a touch recorder and CDP touch input.
 */
async function withTouchPage(
  variant,
  target,
  run,
  { prepare = async () => {}, leave = ontoAgencyName } = {},
) {
  await withDevicePage(variant, async (page) => {
    await resizeFooter(page, page.viewportSize());
    await prepare(page);
    const element = target(page);
    const point = await centerOf(element);
    const outside = await leave(page, point);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-footer :is(a, button)",
      describe: "class",
    });
    await run({
      page,
      element,
      point,
      outside,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

const firstPrimaryLink = (page) =>
  page.locator(".usa-footer__primary-link").first();
const firstSectionButton = (page) => sectionButtons(page).first();
const signupButtonOf = (page) => page.locator(signupButton);
const clicks = recordsOf("footerClicks");

/**
 * Scenario: trusted Chromium touch down on the first navigation link, then
 * release inside.
 * Expected: nothing happens on the down event; release activates it once.
 */
async function expectLinkReleaseActivates({ page, point, touches, touch }) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: "usa-footer__primary-link",
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(await clicks(page), "Touch down must not activate the link").toEqual(
    [],
  );
  await touch("touchEnd");
  await expect.poll(() => clicks(page)).toEqual([1]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: "usa-footer__primary-link",
  });
  await nextFrames(page);
  expect(await clicks(page), "Release must activate the link once").toEqual([
    1,
  ]);
}

/**
 * Scenario: trusted Chromium touch down on the first navigation link, move
 * down onto the agency name, then release there.
 * Expected: nothing is activated.
 */
async function expectLinkMoveOffCancels({
  page,
  point,
  outside,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  const target = "usa-footer__primary-link";
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target },
    { type: "touchmove", trusted: true, count: 1, target, ...outside },
    { type: "touchend", trusted: true, count: 0, target },
  ]);
  await nextFrames(page);
  expect(await clicks(page), "Moving off must cancel the link").toEqual([]);
}

/**
 * Scenario: trusted Chromium touch down on the big footer's first section
 * button, then release inside.
 * Expected: the section stays closed while the finger is down and opens on
 * release.
 */
async function expectSectionOpensOnRelease({ page, element, point, touch }) {
  await touch("touchStart", point);
  await nextFrames(page);
  await expectSectionState(page, element, false);
  await touch("touchEnd");
  await expect.poll(() => element.getAttribute("aria-expanded")).toBe("true");
  await expectSectionState(page, element, true);
}

/**
 * Scenario: trusted Chromium touch down on the big footer's first section
 * button, move down onto the agency name and release; then press and release
 * on the button.
 * Expected: the cancelled touch leaves the section closed; the full press
 * and release opens it, so the button was operable all along.
 */
async function expectSectionMoveOffCancels({
  page,
  element,
  point,
  outside,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  const buttonClass = await element.getAttribute("class");
  expect((await touches.events()).map((event) => event.target)).toEqual([
    buttonClass,
    buttonClass,
    buttonClass,
  ]);
  await nextFrames(page);
  await expectSectionState(page, element, false);
  await touch("touchStart", point);
  await touch("touchEnd");
  await expect.poll(() => element.getAttribute("aria-expanded")).toBe("true");
  await expectSectionState(page, element, true);
}

/**
 * Scenario: on the consumer sign-up example with an address typed, trusted
 * Chromium touch down on the Sign up button, then release inside.
 * Expected: the form is not submitted while the finger is down; release
 * submits it once.
 */
async function expectSignupSubmitsOnRelease({ page, point, touch }) {
  await touch("touchStart", point);
  await nextFrames(page);
  expect(
    await submissions(page),
    "Touch down must not submit the sign-up form",
  ).toBe(0);
  await touch("touchEnd");
  await expect
    .poll(() => submissions(page), {
      message: "Release must submit the sign-up form",
    })
    .toBe(1);
  await nextFrames(page);
  expect(
    await submissions(page),
    "Release must submit the sign-up form once",
  ).toBe(1);
}

/**
 * Scenario: on the consumer sign-up example with an address typed, trusted
 * Chromium touch down on the Sign up button, move left to the viewport's
 * edge, off the form, then release there.
 * Expected: the form is not submitted.
 */
async function expectSignupMoveOffCancels({
  page,
  point,
  outside,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  const target = await page.locator(signupButton).getAttribute("class");
  expect(await touches.events(), "Touch phases").toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target },
    { type: "touchmove", trusted: true, count: 1, target, ...outside },
    { type: "touchend", trusted: true, count: 0, target },
  ]);
  await nextFrames(page);
  expect(
    await submissions(page),
    "Moving off the Sign up button must cancel the submission",
  ).toBe(0);
}

describe("default variant", () => {
  test("[FT-T01] Touch down does nothing and release inside activates a navigation link once", async () => {
    await withTouchPage(
      "default",
      firstPrimaryLink,
      expectLinkReleaseActivates,
    );
  });

  test("[FT-T01] Moving off a navigation link before release cancels it", async () => {
    await withTouchPage("default", firstPrimaryLink, expectLinkMoveOffCancels);
  });
});

describe("big variant", () => {
  test("[FT-T01] Touching a section button opens its section only on release", async () => {
    await withTouchPage("big", firstSectionButton, expectSectionOpensOnRelease);
  });

  test("[FT-T01] Moving off a section button before release cancels it", async () => {
    await withTouchPage("big", firstSectionButton, expectSectionMoveOffCancels);
  });
});

describe("consumer sign-up example", () => {
  test("[FT-T01] Touching the Sign up button submits the form only on release", async () => {
    await withTouchPage(
      "signup",
      signupButtonOf,
      expectSignupSubmitsOnRelease,
      signupTouch,
    );
  });

  test("[FT-T01] Moving off the Sign up button before release cancels the submission", async () => {
    await withTouchPage(
      "signup",
      signupButtonOf,
      expectSignupMoveOffCancels,
      signupTouch,
    );
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the sign-up example with one detail broken, as the control
 * describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: on an emulated phone, the Sign up button submits its form as
   * soon as a touch starts on it, then run the release check.
   * Expected: the check rejects the submission made while the finger is
   * down.
   */
  test("[FT-T01] A Sign up button that submits on touch start fails the release check", async () => {
    await withTouchPage(
      "signup",
      signupButtonOf,
      async (context) => {
        await context.element.evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectSignupSubmitsOnRelease(context)).rejects.toThrow(
          "Touch down must not submit the sign-up form",
        );
      },
      signupTouch,
    );
  });
});
