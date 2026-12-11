import { describe } from "vitest";
import { PNG } from "pngjs";
import { test, expect } from "#components/usa-modal/browser.mjs";
import {
  contrast,
  expectBorderContrast,
  expectEachTextContrast,
  expectKeyPaintsFocus,
  nonTextContrastMinimum,
  outlineColor,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { activeMatches } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  capture,
  colorsMatch,
  expectPaintedFocus,
  pixelAt,
  ringCrop,
} from "#support/pixels.mjs";
import {
  closeButton,
  comboInput,
  dateButton,
  dateInput,
  expectOpen,
  footerAction,
  openWithKey,
  opener,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

async function openPainted(page, openModal, variant) {
  await openModal(variant);
  await openWithKey(page);
  await waitForPaint(page);
}

const moveMouseAway = (page) => page.mouse.move(1, 1);

/**
 * Checks a footer action hovered without focus, idle, and focused from the
 * keyboard. Focus moves only between the two neighboring actions.
 */
async function expectStatesContrast(page, selector) {
  let back = "Tab";
  if (await activeMatches(page, selector)) {
    await page.keyboard.press("Tab");
    back = "Shift+Tab";
  }
  expect(await activeMatches(page, selector)).toBe(false);
  await page.locator(selector).hover();
  await expectEachTextContrast(page.locator(selector), {
    state: "hovered",
    largeText: true,
  });
  await moveMouseAway(page);
  await expectEachTextContrast(page.locator(selector), {
    state: "idle",
    largeText: true,
  });
  await page.keyboard.press(back);
  expect(await activeMatches(page, selector)).toBe(true);
  await expectEachTextContrast(page.locator(selector), {
    state: "focused",
    largeText: true,
  });
}

async function expectOpenerStatesContrast(page) {
  await page.locator(opener).hover();
  await expectEachTextContrast(page.locator(opener), {
    state: "hovered",
    largeText: true,
  });
  await moveMouseAway(page);
  await expectEachTextContrast(page.locator(opener), {
    state: "idle",
    largeText: true,
  });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, opener)).toBe(true);
  await expectEachTextContrast(page.locator(opener), {
    state: "focused",
    largeText: true,
  });
  await page.keyboard.press("Enter");
  await expectOpen(page);
  await waitForPaint(page);
}

async function expectDialogTextContrast(page) {
  for (const selector of [
    `${wrapper} .usa-modal__heading`,
    `${wrapper} .usa-prose > p`,
  ])
    await expectEachTextContrast(page.locator(selector), {
      state: "idle",
      largeText: true,
    });
  for (const n of [1, 2]) await expectStatesContrast(page, footerAction(n));
}

/**
 * Screenshots every target first, while none has focus, then presses `key`
 * once per target and expects each in turn to gain a painted ring. Taking
 * every "before" image up front keeps the ring of a neighbor that just lost
 * focus out of the comparison. Returns the ring colors.
 */
async function expectRingsInOrder(page, key, selectors) {
  const crops = [];
  for (const selector of selectors) {
    expect(await activeMatches(page, selector)).toBe(false);
    const clip = await ringCrop(page.locator(selector));
    crops.push({ selector, clip, before: await capture(page, clip) });
  }
  const colors = [];
  for (const { selector, clip, before } of crops) {
    await page.keyboard.press(key);
    expect(
      await activeMatches(page, selector),
      `${key} must reach ${selector}`,
    ).toBe(true);
    colors.push(await outlineColor(page.locator(selector)));
    try {
      expectPaintedFocus(before, await capture(page, clip), colors.at(-1));
    } catch (error) {
      error.message = `${selector}: ${error.message}`;
      throw error;
    }
  }
  return colors;
}

/**
 * Opening focuses the first footer action, so it is checked last, when Tab
 * wraps back to it from the close button.
 */
async function expectFooterAndCloseRings(page) {
  const colors = await expectRingsInOrder(page, "Tab", [
    footerAction(2),
    closeButton,
  ]);
  await expectKeyPaintsFocus(page, footerAction(1), "Tab");
  return colors;
}

async function expectOpenerPaintsFocus(page, openModal, variant) {
  await openModal(variant);
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, "#before-modal")).toBe(true);
  await expectKeyPaintsFocus(page, opener, "Tab");
}

const grayscale = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * Pixels inside the icon box that match the icon color and differ from the
 * surface: four arms, a crossing and empty space beside the arms. A missing
 * sprite or a solid square fails.
 */
function expectCloseSymbol(bytes, foreground, background) {
  const png = PNG.sync.read(bytes);
  const fg = grayscale(foreground);
  const bg = grayscale(background);
  expect(
    Math.abs(fg - bg),
    "Close X must differ from the surface",
  ).toBeGreaterThan(40);
  const arms = new Set();
  let painted = 0;
  let crossing = 0;
  let gaps = 0;
  let gapPaint = 0;
  const { width: w, height: h } = png;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const tone = grayscale(pixelAt(png, x, y));
      const isPainted = Math.abs(tone - fg) <= 35 && Math.abs(tone - bg) >= 35;
      const dx = Math.abs(x - w / 2);
      const dy = Math.abs(y - h / 2);
      // Midpoints of each side, between two arms of an X.
      const gap =
        (dx >= w * 0.17 && dx <= w * 0.3 && dy <= h * 0.08) ||
        (dy >= h * 0.17 && dy <= h * 0.3 && dx <= w * 0.08);
      if (gap) {
        gaps += 1;
        if (isPainted) gapPaint += 1;
      }
      if (!isPainted) continue;
      painted += 1;
      if (dx < w / 5 && dy < h / 5) crossing += 1;
      if (dx > w / 8 && dy > h / 8) arms.add(`${x < w / 2}:${y < h / 2}`);
    }
  }
  expect(painted, "Close X must paint visible pixels").toBeGreaterThan(12);
  expect(painted / (w * h), "Close X must keep its shape").toBeLessThan(0.7);
  expect(crossing, "Close X must cross in the center").toBeGreaterThan(2);
  expect(arms.size, "Close X must have four arms").toBe(4);
  expect(gaps).toBeGreaterThan(12);
  expect(
    gapPaint / gaps,
    "Close X must keep space beside its arms",
  ).toBeLessThan(0.2);
}

async function expectCloseIcon(page) {
  const close = page.locator(closeButton);
  const colors = await close.evaluate((element) => ({
    foreground: getComputedStyle(element).color,
    background: getComputedStyle(element.closest(".usa-modal")).backgroundColor,
  }));
  const foreground = rgb(colors.foreground);
  const background = rgb(colors.background);
  expect(contrast(foreground, background)).toBeGreaterThanOrEqual(
    nonTextContrastMinimum,
  );
  const box = await close.locator("svg").boundingBox();
  expect(box).not.toBeNull();
  const clip = {
    x: Math.floor(box.x),
    y: Math.floor(box.y),
    width: Math.ceil(box.width),
    height: Math.ceil(box.height),
  };
  expectCloseSymbol(await capture(page, clip), foreground, background);
}

/**
 * The action's own text paints pixels of its text color, and that color
 * differs from the button fill in lightness, not only in hue.
 */
async function expectActionLabelPaint(page, selector) {
  const button = page.locator(selector);
  const rect = await button.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  });
  expect(rect.width).toBeGreaterThan(12);
  const colors = await solidColors(button);
  expect(
    Math.abs(grayscale(colors.foreground) - grayscale(colors.background)),
    `${selector} text must differ from its fill in lightness`,
  ).toBeGreaterThan(40);
  const png = PNG.sync.read(
    await capture(page, {
      x: Math.floor(rect.x),
      y: Math.floor(rect.y),
      width: Math.ceil(rect.width),
      height: Math.ceil(rect.height),
    }),
  );
  let painted = 0;
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1)
      if (colorsMatch(pixelAt(png, x, y), colors.foreground, 35)) painted += 1;
  expect(painted, `${selector} must paint its label`).toBeGreaterThan(10);
}

async function emulateForcedColors(page) {
  await page.emulateMedia({ forcedColors: "active" });
  await expectForcedColorsApplied(page);
}

describe("default variant", () => {
  /**
   * A ring on all four sides is a stricter project expectation than the
   * criterion asks for.
   * Scenario: Tab from the sentinel onto the opener.
   * Expected: a focus ring in the outline color is painted on all four sides.
   */
  test("[MD-V01] Keyboard focus paints a ring around the opener", async ({
    page,
    openModal,
  }) => {
    await expectOpenerPaintsFocus(page, openModal, "default");
  });

  test("[MD-V01] Keyboard focus paints a ring around each footer action and the close button", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "default");
    await expectFooterAndCloseRings(page);
  });

  test("[MD-V02] The opener, heading, description and footer actions have at least 4.5:1 contrast in every state", async ({
    page,
    openModal,
  }) => {
    await openModal("default");
    await expectOpenerStatesContrast(page);
    await expectDialogTextContrast(page);
  });

  /**
   * Scenario: measure the close icon and its focus ring against the dialog
   * surface, and inspect the painted icon.
   * Expected: 3:1 for both, and the painted icon is an X.
   */
  test("[MD-V03] The close X and its focus ring have at least 3:1 contrast with the dialog", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "default");
    await expectCloseIcon(page);
    const [, ring] = await expectFooterAndCloseRings(page);
    const surface = await solidColors(page.locator(`${wrapper} .usa-modal`));
    expect(contrast(ring, surface.background)).toBeGreaterThanOrEqual(
      nonTextContrastMinimum,
    );
  });

  /**
   * Scenario: inspect the painted footer labels and close icon by lightness.
   * Expected: each action is identified by its painted text and the close
   * button by its X shape. Neither relies on hue.
   */
  test("[MD-V04] Footer actions show painted text labels and the close button an X shape, without relying on hue", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "default");
    for (const selector of [footerAction(1), footerAction(2)])
      await expectActionLabelPaint(page, selector);
    await expectCloseIcon(page);
  });

  /**
   * Scenario: forced colors are active while the dialog is open.
   * Expected: the footer labels and close X stay painted, and keyboard focus
   * still paints a ring on each control.
   */
  test(
    "[MD-V05] Forced colors keep footer labels, the close X and focus rings painted",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openModal }) => {
      await emulateForcedColors(page);
      await openPainted(page, openModal, "default");
      for (const selector of [footerAction(1), footerAction(2)])
        await expectActionLabelPaint(page, selector);
      await expectCloseIcon(page);
      await expectFooterAndCloseRings(page);
    },
  );
});

describe("large variant", () => {
  test("[MD-V01] Keyboard focus paints a ring around each footer action and the close button", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "large");
    await expectFooterAndCloseRings(page);
  });

  test("[MD-V02] The opener, heading, description and footer actions have at least 4.5:1 contrast in every state", async ({
    page,
    openModal,
  }) => {
    await openModal("large");
    await expectOpenerStatesContrast(page);
    await expectDialogTextContrast(page);
  });
});

describe("forced-action variant", () => {
  test("[MD-V01] Keyboard focus paints a ring around the opener", async ({
    page,
    openModal,
  }) => {
    await expectOpenerPaintsFocus(page, openModal, "forced-action");
  });

  test("[MD-V01] Keyboard focus paints a ring around both footer actions", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "forced-action");
    await expectRingsInOrder(page, "Tab", [footerAction(2)]);
    await expectKeyPaintsFocus(page, footerAction(1), "Tab");
  });

  test("[MD-V02] The opener, heading, description and footer actions have at least 4.5:1 contrast in every state", async ({
    page,
    openModal,
  }) => {
    await openModal("forced-action");
    await expectOpenerStatesContrast(page);
    await expectDialogTextContrast(page);
  });

  test("[MD-V04] Both footer actions show painted text labels, without relying on hue", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "forced-action");
    for (const selector of [footerAction(1), footerAction(2)])
      await expectActionLabelPaint(page, selector);
  });
});

describe("nested-form variant", () => {
  /**
   * The nested fields come before the footer, so Shift+Tab reaches them from
   * the first footer action without wrapping.
   */
  test("[MD-V01] Keyboard focus paints a ring around the combo box, calendar button and date field", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "nested-form");
    await expectRingsInOrder(page, "Shift+Tab", [
      comboInput,
      dateButton,
      dateInput,
    ]);
  });

  test("[MD-V02] Dialog text, labels, hint and typed field text have at least 4.5:1 contrast", async ({
    page,
    openModal,
  }) => {
    await openModal("nested-form");
    await expectOpenerStatesContrast(page);
    await expectDialogTextContrast(page);
    await expectEachTextContrast(
      page.locator(`${wrapper} :is(.usa-label, .usa-hint)`),
      { state: "idle", largeText: true },
    );
    // The combo box keeps only a chosen option, so pick one from its list.
    for (const [selector, keys] of [
      [comboInput, [..."Combo", "ArrowDown", "Enter"]],
      [dateInput, [..."06/15/2026"]],
    ]) {
      await page.locator(selector).focus();
      for (const key of keys) await page.keyboard.press(key);
      expect(await activeMatches(page, selector)).toBe(true);
      await expectEachTextContrast(page.locator(selector), {
        state: "focused",
        largeText: true,
      });
      await page.locator(footerAction(2)).focus();
      await expectEachTextContrast(page.locator(selector), {
        state: "idle",
        largeText: true,
      });
    }
  });

  test("[MD-V03] The date field and combo box boundaries are painted with at least 3:1 contrast", async ({
    page,
    openModal,
  }) => {
    await openPainted(page, openModal, "nested-form");
    for (const selector of [dateInput, comboInput])
      await expectBorderContrast(page.locator(selector));
  });

  /**
   * Scenario: forced colors are active while the nested-form dialog is open.
   * Shift+Tab from the first footer action walks back through the combo box,
   * calendar button and date field.
   * Expected: the date field and combo box boundaries stay painted, and
   * keyboard focus paints a ring on the combo box and the date field.
   */
  test(
    "[MD-V05] Forced colors keep date and combo box boundaries and focus rings painted",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openModal }) => {
      await emulateForcedColors(page);
      await openPainted(page, openModal, "nested-form");
      for (const selector of [dateInput, comboInput])
        await expectBorderContrast(page.locator(selector));
      await expectRingsInOrder(page, "Shift+Tab", [comboInput]);
      // In forced colors the calendar button marks focus by recoloring its
      // masked icon, which the date picker suite owns.
      await page.keyboard.press("Shift+Tab");
      expect(await activeMatches(page, dateButton)).toBe(true);
      await expectKeyPaintsFocus(page, dateInput, "Shift+Tab");
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: open the default dialog with its heading recolored to a pale
   * gray.
   * Expected: the text contrast check fails on the heading.
   */
  test(
    "[MD-V02] A pale heading fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openModal("default");
      await page.addStyleTag({
        content:
          ".usa-modal__heading { color: rgb(220, 220, 220) !important; }",
      });
      await openWithKey(page);
      await waitForPaint(page);
      await expect(
        expectEachTextContrast(page.locator(`${wrapper} .usa-modal__heading`), {
          state: "idle",
          largeText: true,
        }),
      ).rejects.toThrow(/must contrast at least/);
    },
  );

  /**
   * Scenario: open the default dialog with a zero-width outline on the footer
   * actions, then Tab to the second action.
   * Expected: the focus paint check fails because no ring pixels appear.
   */
  test(
    "[MD-V01] A suppressed footer focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openPainted(page, openModal, "default");
      const target = page.locator(footerAction(2));
      const color = rgb(
        await target.evaluate(
          (element) => getComputedStyle(element).outlineColor,
        ),
      );
      await page.addStyleTag({
        content: `${wrapper} .usa-modal__footer button { outline-width: 0 !important; }`,
      });
      const clip = await ringCrop(target);
      const before = await capture(page, clip);
      await page.keyboard.press("Tab");
      expect(await activeMatches(page, footerAction(2))).toBe(true);
      const after = await capture(page, clip);
      expect(() => expectPaintedFocus(before, after, color)).toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: open the default dialog with the close icon's sprite hidden.
   * Expected: the close icon check fails because the X paints no pixels.
   */
  test(
    "[MD-V03] A hidden close icon fails the close icon check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openPainted(page, openModal, "default");
      await page.addStyleTag({
        content: `${closeButton} use { visibility: hidden !important; }`,
      });
      await expect(expectCloseIcon(page)).rejects.toThrow(
        "Close X must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: open the nested-form dialog with the top 4px of the date field
   * clipped away.
   * Expected: the boundary check fails because the top border is not painted.
   */
  test(
    "[MD-V03] A clipped date field border fails the boundary check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openPainted(page, openModal, "nested-form");
      await page.addStyleTag({
        content: `${dateInput} { clip-path: inset(4px 0 0 0) !important; }`,
      });
      await expect(
        expectBorderContrast(page.locator(dateInput)),
      ).rejects.toThrow("must paint its top boundary");
    },
  );

  /**
   * Scenario: open the default dialog with the close icon's box filled in its
   * own color.
   * Expected: the close icon shape check fails because the X loses its shape.
   */
  test(
    "[MD-V04] A solid square in place of the close X fails the close icon shape check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openPainted(page, openModal, "default");
      await page.addStyleTag({
        content: `${closeButton} svg { background: currentColor !important; }`,
      });
      await expect(expectCloseIcon(page)).rejects.toThrow(
        "Close X must keep its shape",
      );
    },
  );

  /**
   * Scenario: open the default dialog with transparent footer action text.
   * Expected: the label paint check fails because the label paints no
   * pixels.
   */
  test(
    "[MD-V04] Transparent footer text fails the label paint check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openPainted(page, openModal, "default");
      await page.addStyleTag({
        content: `${wrapper} .usa-modal__footer button { -webkit-text-fill-color: transparent !important; }`,
      });
      await expect(
        expectActionLabelPaint(page, footerAction(1)),
      ).rejects.toThrow("must paint its label");
    },
  );
});
