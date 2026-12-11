import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-identifier/fixture.mjs";
import { expectPartsFit } from "#components/usa-identifier/fit.mjs";
import {
  clicks,
  links,
  linksOf,
} from "#components/usa-identifier/identifier.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

// A touched link's text, or the alt text of a logo's image.
const linkName = (element) =>
  element.textContent.trim() ||
  element.querySelector("img")?.getAttribute("alt");

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each link in turn: each logo, the disclaimer's agency links, the required
 * links and the USA.gov link.
 * Expected: the identifier fits the narrow viewport, and each tap lands on
 * the tapped link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const layout = linksOf(variant);
  await expectPartsFit(
    page,
    layout.filter(({ kind }) => kind === "logo").length,
  );
  const touches = await recordTouches(page, {
    within: links,
    describe: linkName,
  });
  for (const link of await page.locator(links).all()) await link.tap();
  await nextFrames(page);
  expect(await touches.events(), "Touch starts").toMatchObject(
    layout.map(({ label }) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page), "Activations after one tap on each link").toEqual(
    layout.map((_, index) => index),
  );
}

describe("default variant", () => {
  test("[ID-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("multiple-logos variant", () => {
  test("[ID-T01] A single-finger tap activates each logo and link once", async () => {
    await withDevicePage("multiple-logos", (page) =>
      expectEachTapActivatesOnce(page, "multiple-logos"),
    );
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("no-logos-spanish", (page) =>
      expectEachTapActivatesOnce(page, "no-logos-spanish"),
    );
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("taxpayer-disclaimer", (page) =>
      expectEachTapActivatesOnce(page, "taxpayer-disclaimer"),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the USA.gov link also activates when a
   * touch starts on it.
   * Expected: the tap check rejects the second activation from one tap.
   */
  test(
    "[ID-T01] A link that also activates on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .locator(links)
          .last()
          .evaluate((link) =>
            link.addEventListener("touchstart", () => link.click(), {
              passive: true,
            }),
          );
        await expect(
          expectEachTapActivatesOnce(page, "default"),
        ).rejects.toThrow("Activations after one tap on each link");
      });
    },
  );
});
