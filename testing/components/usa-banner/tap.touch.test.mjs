import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-banner/fixture.mjs";
import {
  copy,
  expectGuidanceOpen,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. Both
 * devices are narrower than the banner's 640px tablet breakpoint, so the
 * banner shows its full-width mobile button.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: two trusted single-finger taps on the banner's button.
 * Expected: the first tap opens the guidance and the second closes it, each
 * a single touch that lands on the button.
 */
async function expectTapsToggle(page, variant) {
  const button = toggle(page);
  await expectGuidanceOpen(button, false);
  const touches = await recordTouches(page, {
    within: "button",
    describe: "text",
  });
  await button.tap();
  await expectGuidanceOpen(button, true);
  await button.tap();
  await expectGuidanceOpen(button, false);
  const touch = {
    type: "touchstart",
    count: 1,
    trusted: true,
    target: copy[variant].action,
  };
  expect(await touches.events(), "Touch starts").toMatchObject([touch, touch]);
}

describe("default variant", () => {
  test("[BN-T01] A tap opens the guidance and a second tap closes it", async () => {
    await withDevicePage("default", (page) =>
      expectTapsToggle(page, "default"),
    );
  });
});

describe("default-spanish variant", () => {
  test("[BN-T01] A tap opens the guidance and a second tap closes it", async () => {
    await withDevicePage("default-spanish", (page) =>
      expectTapsToggle(page, "default-spanish"),
    );
  });
});

describe("mil variant", () => {
  test("[BN-T01] A tap opens the guidance and a second tap closes it", async () => {
    await withDevicePage("mil", (page) => expectTapsToggle(page, "mil"));
  });
});

describe("mil-spanish variant", () => {
  test("[BN-T01] A tap opens the guidance and a second tap closes it", async () => {
    await withDevicePage("mil-spanish", (page) =>
      expectTapsToggle(page, "mil-spanish"),
    );
  });
});

describe("consumer web component example", () => {
  test("[BN-T01] A tap opens the guidance and a second tap closes it", async () => {
    await withDevicePage("web-component", (page) =>
      expectTapsToggle(page, "web-component"),
    );
  });
});
