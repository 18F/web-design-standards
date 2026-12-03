import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-footer/fixture.mjs";
import {
  controls,
  expectSectionState,
  resizeFooter,
  sectionButtons,
} from "#components/usa-footer/footer.mjs";
import {
  expectFooterFits,
  expectMobileBigFooterFits,
  textBlockCounts,
} from "#components/usa-footer/fit.mjs";

// Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
// useful browser evidence, not a claim about physical-device behavior. Both
// devices are narrower than the 480px footer breakpoint in portrait, so the
// big footer shows its section buttons, and wider in landscape.
const withFixturePage = useDeviceBrowser({ startFixtureServer });

async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) => {
    await resizeFooter(page, page.viewportSize());
    await run(page);
  });
}

const links = ".usa-footer a";
const clicks = recordsOf("footerClicks");
const positionAmong = (locator, selector) =>
  locator.evaluate(
    (element, among) => [...document.querySelectorAll(among)].indexOf(element),
    selector,
  );

/**
 * Taps `target` once and returns its position among the footer's controls,
 * which the touch recorder reports as the touched element.
 */
async function tapControl(target) {
  const position = await positionAmong(target, controls);
  await target.tap();
  return position;
}

/**
 * Scenario: with trusted single-finger taps, tap each link in turn and, on
 * the big footer, open each section by tap, tap its links and close it.
 * Expected: every tap lands once on the control it touched, each link
 * activates exactly once, and each section opens and closes on its tap.
 */
async function expectTapsOperateFooter(page) {
  const touches = await recordTouches(page, {
    within: ".usa-footer :is(a, button)",
    // Runs in the page, so it repeats the controls selector.
    describe: (element) =>
      [
        ...document.querySelectorAll(".usa-footer :is(a, button, input)"),
      ].indexOf(element),
  });
  const tapped = [];
  const activated = [];
  const tapLink = async (link) => {
    activated.push(await positionAmong(link, links));
    tapped.push(await tapControl(link));
  };
  const buttons = await sectionButtons(page).all();
  if (!buttons.length)
    for (const link of await page.locator(links).all()) await tapLink(link);
  else {
    await tapLink(page.locator(links).first());
    for (const button of buttons) {
      tapped.push(await tapControl(button));
      await expectSectionState(page, button, true);
      const list = page.locator(
        `#${await button.getAttribute("aria-controls")}`,
      );
      for (const link of await list.locator("a").all()) await tapLink(link);
      tapped.push(await tapControl(button));
      await expectSectionState(page, button, false);
    }
    for (const link of await page
      .locator(".usa-footer__secondary-section a")
      .all())
      await tapLink(link);
  }
  expect(await touches.events(), "Recorded touches").toMatchObject(
    tapped.map((target) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target,
    })),
  );
  expect(await clicks(page), "Links activated").toEqual(activated);
  expect(activated.length, "Every footer link must be tapped").toBe(
    await page.locator(links).count(),
  );
}

/**
 * Scenario: in portrait, check the footer, opening each big footer section
 * by tap, then rotate to landscape and check it again.
 * Expected: in both orientations every shown text block fits without
 * clipping, overlap or horizontal scrolling.
 */
async function expectFooterFitsBothOrientations(page, variant) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  if (variant === "big")
    await expectMobileBigFooterFits(page, { press: (button) => button.tap() });
  else await expectFooterFits(page, textBlockCounts[variant]);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await resizeFooter(page, page.viewportSize());
  await expectFooterFits(page, textBlockCounts[variant]);
}

describe("default variant", () => {
  test("[FT-T02] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", expectTapsOperateFooter);
  });

  test("[FT-T03] The footer fits the device in portrait and landscape", async () => {
    await withDevicePage("default", (page) =>
      expectFooterFitsBothOrientations(page, "default"),
    );
  });
});

describe("big variant", () => {
  test("[FT-T02] Single taps open and close each section and activate each link once", async () => {
    await withDevicePage("big", expectTapsOperateFooter);
  });

  test("[FT-T03] The footer fits the device in portrait and landscape", async () => {
    await withDevicePage("big", (page) =>
      expectFooterFitsBothOrientations(page, "big"),
    );
  });
});

describe("slim variant", () => {
  test("[FT-T02] A single-finger tap activates each link once", async () => {
    await withDevicePage("slim", expectTapsOperateFooter);
  });

  test("[FT-T03] The footer fits the device in portrait and landscape", async () => {
    await withDevicePage("slim", (page) =>
      expectFooterFitsBothOrientations(page, "slim"),
    );
  });
});
