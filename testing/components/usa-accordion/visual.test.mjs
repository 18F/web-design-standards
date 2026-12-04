import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import {
  expectFocusRingContrast,
  expectTextContrast,
  nonTextContrastMinimum,
  rgb,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import { expectPaintedFocus } from "#support/pixels.mjs";
import {
  buttonAt,
  buttons,
  expectFocusedControl,
  expectOpenPanels,
  panelIds,
  tabToButton,
} from "#components/usa-accordion/assertions.mjs";
import {
  buttonImage,
  expectButtonTextContrast,
  expectForcedColorsKeepButtonsAndFocus,
  expectStateShapes,
  iconShape,
  paintedIcon,
  unfocusedImages,
} from "#components/usa-accordion/paint.mjs";

const openPanelText = (page) =>
  page.locator(
    ".usa-accordion__content:not([hidden]) :is(p, li, a):not(:has(p, li))",
  );

/** The computed outline of the focused button, as the color the ring paints. */
async function focusOutlineColor(button) {
  const outline = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.outlineColor,
      width: Number.parseFloat(style.outlineWidth),
      style: style.outlineStyle,
    };
  });
  expect(outline.width, "Focused button outline width").toBeGreaterThan(0);
  expect(outline.style, "Focused button outline style").not.toBe("none");
  return rgb(outline.color);
}

/**
 * Scenario: Tab from the sentinel through all five buttons; the first is open
 * and the rest are closed.
 * Expected: each focused button paints its computed outline color on all four
 * sides, with unbroken edges.
 */
async function expectFocusRingOnEachButton(page, prefix = "") {
  const before = await unfocusedImages(page);
  for (const [index, id] of panelIds(prefix).entries()) {
    await page.keyboard.press("Tab");
    await expectFocusedControl(page, id);
    const button = buttonAt(page, index);
    expectPaintedFocus(
      before[index],
      await buttonImage(page, button),
      await focusOutlineColor(button),
    );
  }
}

/**
 * Scenario: inspect each button idle and hovered, then open each panel in
 * turn and inspect its text.
 * Expected: button titles and panel text have at least 4.5:1 contrast.
 */
async function expectTextContrastInEveryState(page) {
  const all = await buttons(page).all();
  expect(all, "Buttons").toHaveLength(5);
  for (const button of all) await expectButtonTextContrast(button, "idle");
  for (const button of all) {
    await button.hover();
    await expectButtonTextContrast(button, "hovered");
  }
  await page.mouse.move(0, 0);
  for (const [index, button] of all.entries()) {
    if ((await button.getAttribute("aria-expanded")) === "false")
      await button.click();
    await page.mouse.move(0, 0);
    const text = await openPanelText(page).all();
    expect(text.length, `Panel ${index + 1} text elements`).toBeGreaterThan(0);
    for (const element of text)
      await expectTextContrast(element, { state: `panel ${index + 1} open` });
  }
}

/**
 * Scenario: measure the painted plus or minus icon of each button idle and
 * hovered.
 * Expected: the icon's solid color has at least 3:1 contrast with the button
 * fill it sits on.
 */
async function expectIconContrastInEveryState(page) {
  const all = await buttons(page).all();
  expect(all, "Buttons").toHaveLength(5);
  for (const [index, button] of all.entries()) {
    const idle = await paintedIcon(page, button);
    expect(idle.ratio, `Button ${index + 1} idle icon`).toBeGreaterThanOrEqual(
      nonTextContrastMinimum,
    );
    await button.hover();
    const hovered = await paintedIcon(page, button);
    expect(
      hovered.ratio,
      `Button ${index + 1} hovered icon`,
    ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
    await page.mouse.move(0, 0);
  }
}

/**
 * Scenario: Tab to an open and a closed button and measure the colors on both
 * sides of the painted ring.
 * Expected: the ring has at least 3:1 contrast with every prevalent adjacent
 * color: the page outside and the button fill inside.
 */
async function expectFocusRingContrastOnOpenAndClosed(page) {
  const before = await unfocusedImages(page);
  for (const index of [0, 1]) {
    await page.keyboard.press("Tab");
    const button = buttonAt(page, index);
    expectFocusRingContrast(
      before[index],
      await buttonImage(page, button),
      await focusOutlineColor(button),
    );
  }
}

/**
 * Scenario: remove all hue from the page and compare the icons of the open
 * and a closed button, idle and hovered, then after toggling both.
 * Expected: the open button shows a minus and the closed button a plus, so
 * shape alone tells the states apart.
 */
async function expectIconShapeShowsState(page) {
  await page.addStyleTag({ content: "html { filter: grayscale(1); }" });
  const open = buttonAt(page, 0);
  const closed = buttonAt(page, 1);
  await expectStateShapes(page, open, closed);
  await open.hover();
  expect(iconShape(await paintedIcon(page, open)), "Hovered open icon").toBe(
    "minus",
  );
  await closed.hover();
  expect(
    iconShape(await paintedIcon(page, closed)),
    "Hovered closed icon",
  ).toBe("plus");
  await closed.click();
  await page.mouse.move(0, 0);
  await expectStateShapes(page, closed, open);
}

/**
 * Scenario: with the tall first panel open, Tab to the second button (the
 * browser scrolls it into view) and open it with `press`. Opening it closes
 * the first panel, which moves the button above the viewport unless the
 * script scrolls it back.
 * Expected: the focused button is entirely inside the viewport and nothing
 * covers it.
 */
async function expectOpenedButtonStaysInView(page, press) {
  await expectOpenPanels(page, [0]);
  await tabToButton(page, 1);
  await expectInViewAndUncovered(buttonAt(page, 1));
  await press();
  await expectOpenPanels(page, [1]);
  await expectFocusedControl(page, "a2");
  await expectInViewAndUncovered(buttonAt(page, 1));
}

describe("default variant", () => {
  test("[AC-V01] Keyboard focus paints a ring on each open and closed button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectFocusRingOnEachButton(page);
  });

  test("[AC-V02] Button titles and panel text have at least 4.5:1 contrast", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectTextContrastInEveryState(page);
  });

  test("[AC-V03] Plus and minus icons have at least 3:1 contrast", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectIconContrastInEveryState(page);
  });

  /**
   * Scenario: Tab to the open and a closed default accordion button and sample
   * the colors on both sides of the focus ring.
   * Expected: the ring has at least 3:1 contrast with the page outside and
   * with the light gray button fill inside.
   */
  test(
    "[AC-V04] The focus ring has at least 3:1 contrast with the page and the button",
    { tags: ["AC-FOCUS-CONTRAST"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await expectFocusRingContrastOnOpenAndClosed(page);
    },
  );

  test("[AC-V05] Icon shape shows the open state without color", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectIconShapeShowsState(page);
  });

  /**
   * Scenario: emulate forced colors on the default accordion, inspect the open
   * and a closed button, then Tab to each.
   * Expected: each button keeps a boundary with at least 3:1 contrast, the
   * icons show minus and plus, and focus paints a system-color ring with at
   * least 3:1 contrast with the page.
   */
  test(
    "[AC-V06] Forced colors keep button boundaries, icons and focus visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAccordion }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAccordion("default");
      await expectForcedColorsKeepButtonsAndFocus(page);
    },
  );

  /**
   * Negative controls break one fixture detail and prove the named check
   * rejects it.
   *
   * Scenario: remove the focus ring from every button.
   * Expected: the focus paint check rejects the missing outline style.
   */
  test(
    "[AC-V01] A button without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content: ".usa-accordion__button:focus { outline: none !important; }",
      });
      await expect(expectFocusRingOnEachButton(page)).rejects.toThrow(
        /outline style/,
      );
    },
  );

  /**
   * Scenario: make the focus ring transparent.
   * Expected: the focus paint check rejects a ring that paints no pixels.
   */
  test(
    "[AC-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content:
          ".usa-accordion__button:focus { outline-color: transparent !important; }",
      });
      await expect(expectFocusRingOnEachButton(page)).rejects.toThrow(
        /must paint visible pixels/,
      );
    },
  );

  /**
   * Scenario: color the button titles light gray (#adadad).
   * Expected: the text contrast check rejects the idle button text.
   */
  test(
    "[AC-V02] Light button text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content: ".usa-accordion__button { color: #adadad !important; }",
      });
      await expect(expectTextContrastInEveryState(page)).rejects.toThrow(
        /\(idle\) must contrast at least 4\.5:1/,
      );
    },
  );

  /**
   * Scenario: color the panel text light gray (#adadad).
   * Expected: the text contrast check rejects the first open panel's text.
   */
  test(
    "[AC-V02] Light panel text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content: ".usa-accordion__content { color: #adadad !important; }",
      });
      await expect(expectTextContrastInEveryState(page)).rejects.toThrow(
        /\(panel 1 open\) must contrast at least 4\.5:1/,
      );
    },
  );

  /**
   * Scenario: fill the buttons with dark gray (#3d4551) behind the dark icon.
   * Expected: the icon contrast check rejects the first idle icon.
   */
  test(
    "[AC-V03] An icon on a dark button fill fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content:
          ".usa-accordion__button { background-color: #3d4551 !important; }",
      });
      await expect(expectIconContrastInEveryState(page)).rejects.toThrow(
        /Button 1 idle icon/,
      );
    },
  );

  /**
   * Scenario: color the focus ring pale gray (#c6cace).
   * Expected: the ring contrast check rejects the ring.
   */
  test(
    "[AC-V04] A pale focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content:
          ".usa-accordion__button:focus { outline-color: #c6cace !important; }",
      });
      await expect(
        expectFocusRingContrastOnOpenAndClosed(page),
      ).rejects.toThrow(/must contrast at least 3:1/);
    },
  );

  /**
   * Scenario: give every closed button the open button's minus icon.
   * Expected: the icon state check rejects the closed icon's shape.
   */
  test(
    "[AC-V05] A closed button showing the open icon fails the icon state check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      const openIcon = await buttonAt(page, 0).evaluate(
        (element) => getComputedStyle(element).backgroundImage,
      );
      await page.addStyleTag({
        content: `.usa-accordion__button[aria-expanded="false"] { background-image: ${openIcon} !important; }`,
      });
      await expect(expectIconShapeShowsState(page)).rejects.toThrow(
        /Closed icon/,
      );
    },
  );

  /**
   * Scenario: emulate forced colors on the default accordion and repaint each
   * button border in the Canvas page color.
   * Expected: the forced-colors check rejects the missing top boundary.
   */
  test(
    "[AC-V06] A button without a boundary fails the forced-colors boundary check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openAccordion }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAccordion("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-accordion__button { border-color: Canvas !important; forced-color-adjust: auto; }",
      });
      await expect(expectForcedColorsKeepButtonsAndFocus(page)).rejects.toThrow(
        /top edge of the boundary must contrast at least 3:1/,
      );
    },
  );
});

describe("bordered variant", () => {
  test("[AC-V01] Keyboard focus paints a ring on each open and closed button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectFocusRingOnEachButton(page, "b-");
  });

  test("[AC-V02] Button titles and panel text have at least 4.5:1 contrast", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectTextContrastInEveryState(page);
  });

  test("[AC-V03] Plus and minus icons have at least 3:1 contrast", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectIconContrastInEveryState(page);
  });
});

describe("multiselectable variant", () => {
  test("[AC-V01] Keyboard focus paints a ring on each open and closed button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectFocusRingOnEachButton(page, "m-");
  });
});

describe("icon-start variant", () => {
  test("[AC-V01] Keyboard focus paints a ring on each open and closed button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectFocusRingOnEachButton(page, "s-");
  });

  test("[AC-V05] Icon shape shows the open state without color", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectIconShapeShowsState(page);
  });
});

describe("icon-end variant", () => {
  test("[AC-V01] Keyboard focus paints a ring on each open and closed button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectFocusRingOnEachButton(page);
  });

  test("[AC-V03] Plus and minus icons have at least 3:1 contrast", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectIconContrastInEveryState(page);
  });

  test("[AC-V05] Icon shape shows the open state without color", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectIconShapeShowsState(page);
  });

  /**
   * Scenario: emulate forced colors on the icon-end accordion, inspect the open
   * and a closed button, then Tab to each.
   * Expected: each button keeps a boundary with at least 3:1 contrast, the
   * icons show minus and plus, and focus paints a system-color ring with at
   * least 3:1 contrast with the page.
   */
  test(
    "[AC-V06] Forced colors keep button boundaries, icons and focus visible",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openAccordion }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openAccordion("icon-end");
      await expectForcedColorsKeepButtonsAndFocus(page);
    },
  );
});

describe("consumer long panel example", () => {
  test("[AC-V07] Opening a panel with Enter keeps the focused button in view", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("long-panel");
    await expectOpenedButtonStaysInView(page, () =>
      page.keyboard.press("Enter"),
    );
  });

  test("[AC-V07] Opening a panel with a click keeps the button in view", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("long-panel");
    await expectOpenedButtonStaysInView(page, () => buttonAt(page, 1).click());
  });

  /**
   * Scenario: Tab to the second button, then scroll the page back to the top.
   * Expected: the in-view check rejects a focused button outside the
   * viewport.
   */
  test(
    "[AC-V07] A button scrolled out of view fails the in-view check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("long-panel");
      await tabToButton(page, 1);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(expectInViewAndUncovered(buttonAt(page, 1))).rejects.toThrow(
        /outside the/,
      );
    },
  );

  /**
   * Scenario: Tab to the second button, then cover the viewport with a fixed
   * white layer.
   * Expected: the in-view check rejects a covered focused button.
   */
  test(
    "[AC-V07] A button covered by other content fails the in-view check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("long-panel");
      await tabToButton(page, 1);
      await page.addStyleTag({
        content:
          "body::after { content: ''; position: fixed; inset: 0; background: white; }",
      });
      await expect(expectInViewAndUncovered(buttonAt(page, 1))).rejects.toThrow(
        /covered/,
      );
    },
  );
});
