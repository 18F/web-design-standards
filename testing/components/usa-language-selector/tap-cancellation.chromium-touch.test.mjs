import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-language-selector/fixture.mjs";
import {
  countLinkClicks,
  expectListOpen,
  linkNames,
  linksFor,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation, 412px wide, shows the in-header
 * example's mobile copy; it is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens `variant` on an emulated Pixel 7, records every touch event with the
 * text of the button or link it touched and hands `run` the center of the
 * closed button.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const button = toggle(page);
    await expectListOpen(button, false);
    const point = await centerOf(button);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "button, a",
      describe: (element) => element.textContent.trim().replace(/\s+/g, " "),
    });
    await run({ page, button, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the closed button, then release
 * on it.
 * Expected: the press leaves the list closed; the release opens it.
 */
async function expectReleaseOpens({ page, button, point, touches, touch }) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: "Languages",
        ...point,
      },
    ]);
  await nextFrames(page);
  await expectListOpen(button, false);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
  await expectListOpen(button, true);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: "Languages",
  });
}

/**
 * Scenario: trusted Chromium touch down on the closed button, move to the
 * page's left edge, off the selector, then release; then press and release on the button.
 * Expected: the cancelled touch leaves the list closed; the full press and
 * release opens it, so the button was operable all along.
 */
async function expectButtonMoveOffCancels({
  page,
  button,
  point,
  touches,
  touch,
}) {
  const outside = await pointOutside(page, point, ".usa-language-container");
  await touch("touchStart", point);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: "Languages" },
    { type: "touchmove", trusted: true, count: 1, ...outside },
    { type: "touchend", trusted: true, count: 0 },
  ]);
  await nextFrames(page);
  await expectListOpen(button, false);
  await touch("touchStart", point);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
}

/**
 * Scenario: open the list by touch, touch down on the Español link, move to
 * the page's left edge and release.
 * Expected: the cancelled touch sends no click to any link.
 */
async function expectLinkMoveOffCancels({
  page,
  button,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
  const links = await linksFor(button);
  await countLinkClicks(links);
  const chosen = linkNames.findIndex((name) => name.startsWith("Español"));
  const linkPoint = await centerOf(links.nth(chosen));
  const outside = await pointOutside(
    page,
    linkPoint,
    ".usa-language-container",
  );
  await touches.clear();
  await touch("touchStart", linkPoint);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(
    (await touches.events()).map((event) => event.target),
    "Touched link",
  ).toEqual([linkNames[chosen], linkNames[chosen], linkNames[chosen]]);
  await nextFrames(page);
  expect(
    await page.evaluate(() => window.linkClicks),
    "Link clicks after moving off",
  ).toEqual(linkNames.map(() => 0));
}

describe("three-or-more variant", () => {
  test("[LN-T03] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("three-or-more", expectReleaseOpens);
  });

  test("[LN-T03] Moving off the button before release cancels it", async () => {
    await withTouchPage("three-or-more", expectButtonMoveOffCancels);
  });

  test("[LN-T03] Moving off a link before release cancels it", async () => {
    await withTouchPage("three-or-more", expectLinkMoveOffCancels);
  });
});

describe("unstyled variant", () => {
  test("[LN-T03] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("unstyled", expectReleaseOpens);
  });

  test("[LN-T03] Moving off the button before release cancels it", async () => {
    await withTouchPage("unstyled", expectButtonMoveOffCancels);
  });

  test("[LN-T03] Moving off a link before release cancels it", async () => {
    await withTouchPage("unstyled", expectLinkMoveOffCancels);
  });
});

describe("in-header variant", () => {
  test("[LN-T03] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("in-header", expectReleaseOpens);
  });

  test("[LN-T03] Moving off the button before release cancels it", async () => {
    await withTouchPage("in-header", expectButtonMoveOffCancels);
  });

  test("[LN-T03] Moving off a link before release cancels it", async () => {
    await withTouchPage("in-header", expectLinkMoveOffCancels);
  });
});
