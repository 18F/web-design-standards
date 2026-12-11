import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";
import {
  closeButton,
  expectClosedAt,
  expectOpen,
  footerAction,
  openCount,
  opener,
  overlayPoint,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

/**
 * Playwright's touchscreen API exposes tap only. Chromium CDP supplies
 * separate trusted touch phases here. This is device emulation, not physical
 * hardware.
 */
const withDevicePage = useDeviceBrowser({
  startFixtureServer,
  contextOptions: { reducedMotion: "reduce" },
});

/**
 * Opens a variant on the emulated device, records touch phases and trusted
 * clicks, and passes CDP touch input.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend", "touchcancel"],
    });
    await page.evaluate(() => {
      window.modalClicks = 0;
      document.addEventListener(
        "click",
        (event) => {
          if (event.isTrusted) window.modalClicks += 1;
        },
        true,
      );
    });
    await run({ page, touches, touch: await cdpTouch(page) });
  });
}

const clicks = recordsOf("modalClicks");

/** The center of `selector`, which a touch there must hit, without scrolling. */
const exposedPoint = (page, selector) =>
  centerOf(page.locator(selector), { scroll: false });

/** Trusted touch events of `types` in order, with the fingers still down. */
const trustedPhases = (types) =>
  types.map((type) => ({
    type,
    trusted: true,
    count: ["touchend", "touchcancel"].includes(type) ? 0 : 1,
  }));

/**
 * One trusted contact at `point`. `ending` is "release" (lift in place),
 * "cancel" (touchcancel) or "away" (move to `away`, then lift). The open
 * state must not change while the finger is down.
 */
async function contact(device, point, ending, away) {
  const { page, touches, touch } = device;
  const open = await openCount(page);
  await touches.clear();
  await page.evaluate(() => {
    window.modalClicks = 0;
  });
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toMatchObject(trustedPhases(["touchstart"]));
  if (ending === "away") {
    await touch("touchMove", away);
    await expect
      .poll(() => touches.events())
      .toMatchObject(trustedPhases(["touchstart", "touchmove"]));
  }
  await nextFrames(page);
  expect(await openCount(page), "Pressing must not change the dialog").toBe(
    open,
  );
  await touch(ending === "cancel" ? "touchCancel" : "touchEnd");
  await expect
    .poll(() => touches.events())
    .toMatchObject(
      trustedPhases(
        {
          release: ["touchstart", "touchend"],
          cancel: ["touchstart", "touchcancel"],
          away: ["touchstart", "touchmove", "touchend"],
        }[ending],
      ),
    );
  await nextFrames(page);
  if (ending !== "release") expect(await clicks(page)).toBe(0);
}

async function openByTouch(device) {
  const { page } = device;
  await contact(device, await exposedPoint(page, opener), "release");
  await expect.poll(() => openCount(page)).toBe(1);
  await expectOpen(page);
  await waitForPaint(page);
}

const onOverlay = (page, { x, y }) =>
  page.evaluate(
    (point) =>
      document
        .elementFromPoint(point.x, point.y)
        .classList.contains("usa-modal-overlay"),
    { x: Math.round(x), y: Math.round(y) },
  );

describe("default variant", () => {
  /**
   * Scenario: touch the opener and cancel; touch it, move onto the button
   * before it and lift; then touch and release on the opener.
   * Expected: neither the cancelled nor the dragged-away touch clicks or
   * opens anything; the release opens the dialog.
   */
  test("[MD-T03] A cancelled or dragged-away touch on the opener leaves the dialog closed, and a release opens it", async () => {
    await withTouchPage("default", async (device) => {
      const { page } = device;
      const point = await exposedPoint(page, opener);
      await contact(device, point, "cancel");
      expect(await openCount(page)).toBe(0);
      const away = await exposedPoint(page, "#before-modal");
      await contact(device, point, "away", away);
      expect(await openCount(page)).toBe(0);
      await contact(device, point, "release");
      await expect.poll(() => openCount(page)).toBe(1);
      await expectOpen(page);
    });
  });

  /**
   * Scenario: for the close button and each footer choice, open the dialog,
   * touch the control and cancel, touch it and move onto the heading before
   * lifting, then touch and release.
   * Expected: the dialog stays open with focus inside after the cancelled
   * and dragged-away touches; the release closes it and returns focus to the
   * opener.
   */
  test("[MD-T03] A cancelled or dragged-away touch on any dialog button keeps it open, and a release closes it", async () => {
    await withTouchPage("default", async (device) => {
      const { page } = device;
      for (const target of [closeButton, footerAction(1), footerAction(2)]) {
        await openByTouch(device);
        const point = await exposedPoint(page, target);
        await contact(device, point, "cancel");
        await expectOpen(page);
        const away = await exposedPoint(page, `${wrapper} .usa-modal__heading`);
        await contact(device, point, "away", away);
        await expectOpen(page);
        await contact(device, point, "release");
        await expect.poll(() => openCount(page)).toBe(0);
        await expectClosedAt(page);
      }
    });
  });

  /**
   * Scenario: open the dialog, touch the overlay and cancel, touch it and
   * move 80px down the overlay before lifting, then touch and release.
   * Expected: the dialog stays open after the cancelled and dragged touches;
   * the release closes it and returns focus to the opener.
   */
  test("[MD-T03] A cancelled or dragged-away touch on the overlay keeps the dialog open, and a release closes it", async () => {
    await withTouchPage("default", async (device) => {
      const { page } = device;
      await openByTouch(device);
      const point = await overlayPoint(page);
      const away = { x: point.x, y: point.y + 80 };
      expect(await onOverlay(page, point)).toBe(true);
      expect(await onOverlay(page, away)).toBe(true);
      await contact(device, point, "cancel");
      expect(await openCount(page)).toBe(1);
      await contact(device, point, "away", away);
      expect(await openCount(page)).toBe(1);
      await contact(device, point, "release");
      await expect.poll(() => openCount(page)).toBe(0);
      await expectClosedAt(page);
    });
  });
});

describe("forced-action variant", () => {
  /**
   * Scenario: open the dialog, touch the overlay and cancel, touch it and
   * release, then touch and release the second footer choice.
   * Expected: the dialog stays open after both overlay touches; the choice
   * closes it and returns focus to the opener. The released overlay touch
   * moves focus to the body (browser default), so only the open state is
   * checked after it.
   */
  test("[MD-T03] A cancelled or released touch on the overlay leaves the dialog open, and a released choice closes it", async () => {
    await withTouchPage("forced-action", async (device) => {
      const { page } = device;
      await openByTouch(device);
      const point = await overlayPoint(page);
      await contact(device, point, "cancel");
      await expectOpen(page);
      await contact(device, point, "release");
      await nextFrames(page);
      expect(await openCount(page)).toBe(1);
      const choice = await exposedPoint(page, footerAction(2));
      await contact(device, choice, "release");
      await expect.poll(() => openCount(page)).toBe(0);
      await expectClosedAt(page);
    });
  });
});
