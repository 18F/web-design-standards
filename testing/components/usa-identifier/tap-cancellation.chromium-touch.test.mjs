import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-identifier/fixture.mjs";
import {
  clicks,
  links,
  linksOf,
} from "#components/usa-identifier/identifier.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: touch down on link `index`, then release on it, or first move to
 * the page's left edge, off every link, and release there.
 * Expected: the press alone activates nothing; release on the link
 * activates it once; release after moving off activates nothing.
 */
async function expectReleaseDecides(page, variant, index, moveOff) {
  const link = page.locator(links).nth(index);
  const point = await centerOf(link);
  const touches = await recordTouches(page, {
    types: ["touchstart", "touchmove", "touchend"],
    within: links,
    describe: (element) =>
      element.textContent.trim() ||
      element.querySelector("img")?.getAttribute("alt"),
  });
  const { label } = linksOf(variant)[index];
  const touch = await cdpTouch(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await nextFrames(page);
  expect(await clicks(page), "Activations while touched").toEqual([]);
  const phases = [
    { type: "touchstart", trusted: true, count: 1, target: label, ...point },
  ];
  if (moveOff) {
    const outside = await pointOutside(page, point, "a");
    await touch("touchMove", outside);
    phases.push({
      type: "touchmove",
      trusted: true,
      count: 1,
      target: label,
      ...outside,
    });
  }
  await touch("touchEnd");
  phases.push({ type: "touchend", trusted: true, count: 0, target: label });
  await expect.poll(() => touches.count()).toBe(phases.length);
  expect(await touches.events(), "Touch phases").toMatchObject(phases);
  await nextFrames(page);
  expect(
    await clicks(page),
    `Activations after release ${moveOff ? "off" : "on"} the link`,
  ).toEqual(moveOff ? [] : [index]);
}

describe("default variant", () => {
  test("[ID-T02] Touch down does nothing and release inside activates the logo once", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, "default", 0, false),
    );
  });

  test("[ID-T02] Moving outside before release cancels the logo", async () => {
    await withDevicePage("default", (page) =>
      expectReleaseDecides(page, "default", 0, true),
    );
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-T02] Touch down does nothing and release inside activates a required link once", async () => {
    await withDevicePage("multiple-logos-spanish", (page) =>
      expectReleaseDecides(page, "multiple-logos-spanish", 7, false),
    );
  });

  test("[ID-T02] Moving outside before release cancels a required link", async () => {
    await withDevicePage("multiple-logos-spanish", (page) =>
      expectReleaseDecides(page, "multiple-logos-spanish", 7, true),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the logo activates as soon as a touch
   * starts on it.
   * Expected: the release check rejects the activation made while the
   * finger is down.
   */
  test(
    "[ID-T02] A link that activates on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .locator(links)
          .first()
          .evaluate((link) =>
            link.addEventListener("touchstart", () => link.click(), {
              passive: true,
            }),
          );
        await expect(
          expectReleaseDecides(page, "default", 0, true),
        ).rejects.toThrow("Activations while touched");
      });
    },
  );
});
