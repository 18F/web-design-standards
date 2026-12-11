import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { expectInsideViewport } from "#support/layout.mjs";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-breadcrumb/fixture.mjs";
import { expectCollapsedTrailFits } from "#components/usa-breadcrumb/fit.mjs";
import {
  links,
  parentLink,
  trails,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. In
 * portrait both phones are narrower than 480px, where the trail shows only
 * the parent link; in landscape both are wider, and every link shows.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

const clicks = recordsOf("breadcrumbClicks");

/**
 * Taps each locator in `targets` once and expects one trusted touch start on
 * each, on the link with the matching label in `labels`, and one activation
 * per tap, of the links at `indexes`.
 */
async function expectTapsActivateOnce(page, targets, labels, indexes) {
  const touches = await recordTouches(page, {
    within: links,
    describe: "text",
  });
  for (const target of targets) await target.tap();
  expect(await touches.events(), "Touch starts").toMatchObject(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page), "Links activated by the taps").toEqual(indexes);
}

/**
 * Scenario: in portrait, where the trail shows only the parent link, a
 * trusted single-finger tap on it.
 * Expected: the parent link fits the viewport, and the tap lands on it and
 * activates it exactly once.
 */
async function expectParentTapActivatesOnce(page, variant) {
  await expectCollapsedTrailFits(page);
  const parent = trails[variant].links.length - 1;
  await expectTapsActivateOnce(
    page,
    [page.locator(parentLink)],
    [trails[variant].links[parent]],
    [parent],
  );
}

/**
 * Scenario: turn the phone to landscape, where the whole trail shows, and
 * tap each link in turn with one finger.
 * Expected: every link lies inside the viewport, and each tap lands on the
 * tapped link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  await rotateToLandscape(page);
  expect(
    await isOrientation(page, "landscape"),
    "The phone must be in landscape",
  ).toBe(true);
  const labels = trails[variant].links;
  await expectInsideViewport(page, { selector: links, count: labels.length });
  await expectTapsActivateOnce(
    page,
    await page.locator(links).all(),
    labels,
    labels.map((_, index) => index),
  );
}

describe("default variant", () => {
  test("[BC-T01] A single-finger tap activates the parent link once in portrait", async () => {
    await withDevicePage("default", (page) =>
      expectParentTapActivatesOnce(page, "default"),
    );
  });

  test("[BC-T01] A single-finger tap activates each link once in landscape", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("truncate variant", () => {
  test("[BC-T01] A single-finger tap activates the parent link once in portrait", async () => {
    await withDevicePage("truncate", (page) =>
      expectParentTapActivatesOnce(page, "truncate"),
    );
  });

  test("[BC-T01] A single-finger tap activates each link once in landscape", async () => {
    await withDevicePage("truncate", (page) =>
      expectEachTapActivatesOnce(page, "truncate"),
    );
  });
});

describe("metadata integration", () => {
  test("[BC-T01] A single-finger tap activates the parent link once in portrait", async () => {
    await withDevicePage("metadata", (page) =>
      expectParentTapActivatesOnce(page, "metadata"),
    );
  });

  test("[BC-T01] A single-finger tap activates each link once in landscape", async () => {
    await withDevicePage("metadata", (page) =>
      expectEachTapActivatesOnce(page, "metadata"),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone in portrait, the parent link also
   * activates when a touch starts on it.
   * Expected: the tap check rejects the second activation from one tap.
   */
  test(
    "[BC-T01] A link that activates on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .locator(parentLink)
          .evaluate((link) =>
            link.addEventListener("touchstart", () =>
              window.breadcrumbClicks.push(2),
            ),
          );
        await expect(
          expectParentTapActivatesOnce(page, "default"),
        ).rejects.toThrow(/Links activated by the taps/);
      });
    },
  );
});
