import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { addPageStyle, unfocusedShot } from "#support/pixels.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  expectEachTextContrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  expectTextContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import {
  expectChevronContrast,
  expectLockContrast,
  expectOpenIconContrast,
  guidanceText,
  headerText,
} from "#components/usa-banner/paint.mjs";
import {
  expectGuidanceOpen,
  shownLabel,
  tabToToggle,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/** Hides every outline, so a ring cannot pass for an underline. */
const noOutlines = "*, *::before, *::after { outline-style: none !important; }";

/**
 * Scenario: Tab onto the closed button, then open the guidance with Enter,
 * comparing each state with a screenshot of the same page with every
 * outline hidden.
 * Expected: focus paints a ring on all four sides of the button, closed and
 * open.
 */
async function expectRingClosedAndOpen(page) {
  await expectRingClosed(page);
  await openFocusedBanner(page);
  await expectFocusPaintedOnFocused(page, await unfocusedShot(page));
}

/**
 * Scenario: Tab onto the closed button, comparing it with a screenshot of
 * the same page with every outline hidden.
 * Expected: focus paints a ring on all four sides of the button.
 */
async function expectRingClosed(page) {
  await tabToToggle(page);
  await expectFocusPaintedOnFocused(page, await unfocusedShot(page));
}

/**
 * Scenario: Tab onto the button and open the guidance with Enter, comparing
 * the open state with a screenshot of the same page with every outline
 * hidden.
 * Expected: focus paints a ring on all four sides of the open button.
 */
async function expectRingOpen(page) {
  await tabToToggle(page);
  await openFocusedBanner(page);
  await expectFocusPaintedOnFocused(page, await unfocusedShot(page));
}

/** Opens the guidance with Enter on the focused button. */
async function openFocusedBanner(page) {
  await page.keyboard.press("Enter");
  await expectGuidanceOpen(toggle(page), true);
  await fontsSettled(page);
}

/**
 * Scenario: read the header text and the shown action text idle and with
 * the pointer over the button, then open the guidance and read both
 * paragraphs.
 * Expected: all text is at least 4.5:1 against the banner's background.
 */
async function expectTextContrastInEachState(page) {
  const button = toggle(page);
  const label = await shownLabel(page);
  await expectTextContrast(headerText(page));
  await expectTextContrast(label);
  await button.hover();
  await expectTextContrast(label, { state: "hovered" });
  await button.click();
  await expectGuidanceOpen(button, true);
  await fontsSettled(page);
  await expectEachTextContrast(guidanceText(page), { minimumCount: 2 });
}

/**
 * Scenario: screenshot the closed banner with and without its chevron, then
 * open the guidance and screenshot it with and without the button's icon
 * and the lock icon.
 * Expected: the chevron, the open button's chevron or close icon and the
 * lock each contrast at least 3:1 with what is behind them.
 */
async function expectIconsContrast(page) {
  const button = toggle(page);
  await expectChevronContrast(page);
  await button.click();
  await page.mouse.move(0, 0);
  await expectGuidanceOpen(button, true);
  await fontsSettled(page);
  await expectOpenIconContrast(page);
  await expectLockContrast(page);
}

/**
 * Scenario: Tab onto the button and sample the colors just inside and just
 * outside its focus ring.
 * Expected: the ring contrasts at least 3:1 with both: the banner's light
 * gray surface around and inside it.
 */
async function expectRingContrast(page) {
  await tabToToggle(page);
  await expectFocusRingContrastOnFocused(page);
}

/**
 * Scenario: screenshot the shown action text idle, with the pointer over the
 * button and with the button focused by the keyboard, with outlines hidden.
 * Expected: an underline runs across the text in each state, so it does not
 * rely on color alone to read as a control.
 */
async function expectUnderlinedInEachState(page) {
  const label = await shownLabel(page);
  const text = normalizeSpace(await label.innerText());
  await expectUnderlinePainted(page, label, `${text} idle`);
  await toggle(page).hover();
  await expectUnderlinePainted(page, label, `${text} hovered`);
  await page.mouse.move(0, 0);
  await tabToToggle(page);
  const removeStyle = await addPageStyle(page, noOutlines);
  await expectUnderlinePainted(page, label, `${text} focused`);
  await removeStyle();
}

describe("default variant", () => {
  test("[BN-V01] Keyboard focus paints a ring on the button, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectRingClosedAndOpen(page);
  });

  test("[BN-V02] Header, button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03] The button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: Tab onto the default story's button, and sample the
   * colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04] The button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05] The action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectUnderlinedInEachState(page);
  });

  test("[BN-V01-mobile] Keyboard focus paints a ring on the closed mobile button", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectRingClosed(page);
  });

  /**
   * Scenario: on a 320px wide screen, Tab onto the default story's
   * full-width button and open the guidance with Enter, comparing the open
   * state with a screenshot of the same page with every outline hidden.
   * Expected: focus paints a ring on all four sides of the open button,
   * including the right side behind the close icon's square.
   */
  test(
    "[BN-V01-mobile] Keyboard focus paints a ring on the open mobile button",
    { tags: ["BN-CLOSE-FOCUS-OBSCURED"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await expectRingOpen(page);
    },
  );

  test("[BN-V02-mobile] Header, mobile button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03-mobile] The mobile button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: on a 320px wide screen, where the ring is drawn inside the
   * full-width button, Tab onto the default story's mobile button and sample
   * the colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04-mobile] The mobile button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05-mobile] The mobile action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectUnderlinedInEachState(page);
  });
});

describe("default-spanish variant", () => {
  test("[BN-V01] Keyboard focus paints a ring on the button, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectRingClosedAndOpen(page);
  });

  test("[BN-V02] Header, button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03] The button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: Tab onto the default-spanish story's button, and sample the
   * colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04] The button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await openBanner("default-spanish");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05] The action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectUnderlinedInEachState(page);
  });
});

describe("mil variant", () => {
  test("[BN-V01] Keyboard focus paints a ring on the button, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectRingClosedAndOpen(page);
  });

  test("[BN-V02] Header, button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03] The button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: Tab onto the mil story's button, and sample the
   * colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04] The button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await openBanner("mil");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05] The action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectUnderlinedInEachState(page);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-V01] Keyboard focus paints a ring on the button, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectRingClosedAndOpen(page);
  });

  test("[BN-V02] Header, button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03] The button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: Tab onto the mil-spanish story's button, and sample the
   * colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04] The button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await openBanner("mil-spanish");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05] The action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectUnderlinedInEachState(page);
  });
});

describe("consumer web component example", () => {
  test("[BN-V01] Keyboard focus paints a ring on the button, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectRingClosedAndOpen(page);
  });

  test("[BN-V02] Header, button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03] The button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: Tab onto the web component's button, and sample the colors
   * just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04] The button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05] The action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectUnderlinedInEachState(page);
  });

  test("[BN-V01-mobile] Keyboard focus paints a ring on the closed mobile button", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectRingClosed(page);
  });

  /**
   * Scenario: on a 320px wide screen, Tab onto the web component's
   * full-width button and open the guidance with Enter, comparing the open
   * state with a screenshot of the same page with every outline hidden.
   * Expected: focus paints a ring on all four sides of the open button,
   * including the right side behind the close icon's square.
   */
  test(
    "[BN-V01-mobile] Keyboard focus paints a ring on the open mobile button",
    { tags: ["BN-CLOSE-FOCUS-OBSCURED"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("web-component");
      await expectRingOpen(page);
    },
  );

  test("[BN-V02-mobile] Header, mobile button and guidance text contrast with the background", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectTextContrastInEachState(page);
  });

  test("[BN-V03-mobile] The mobile button's icons and the lock icon contrast with what is behind them", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectIconsContrast(page);
  });

  /**
   * Scenario: on a 320px wide screen, where the ring is drawn inside the
   * full-width button, Tab onto the web component's mobile button and sample
   * the colors just inside and just outside its focus ring.
   * Expected: the ring contrasts at least 3:1 with the banner's light gray
   * surface on both sides.
   */
  test(
    "[BN-V04-mobile] The mobile button's focus ring contrasts with its surroundings",
    { tags: ["BN-BUTTON-FOCUS-CONTRAST"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("web-component");
      await expectRingContrast(page);
    },
  );

  test("[BN-V05-mobile] The mobile action text is underlined idle, hovered and focused", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectUnderlinedInEachState(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: every outline in the default story's banner is removed.
   * Expected: the focus ring check rejects the unpainted button ring.
   */
  test(
    "[BN-V01] A button without an outline fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content: ".usa-banner :focus { outline: none !important; }",
      });
      await expect(expectRingClosedAndOpen(page)).rejects.toThrow(
        /Outline style on button "Here’s how you know"/,
      );
    },
  );

  /**
   * Scenario: on a 320px wide screen, a square like the close icon's covers
   * the right side of the default story's closed button.
   * Expected: the focus ring check rejects the ring with its right side
   * hidden.
   */
  test(
    "[BN-V01-mobile] A ring covered on one side fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          '.usa-banner__button::before { content: ""; position: absolute; top: 0; right: 0; bottom: 0; width: 48px; background: #dfe1e2; }',
      });
      await expect(expectRingClosed(page)).rejects.toThrow(
        /right edge of the focus ring/,
      );
    },
  );

  /**
   * Scenario: the default story's header text is drawn in light gray.
   * Expected: the text contrast check rejects the faint header text.
   */
  test(
    "[BN-V02] Faint header text fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content: ".usa-banner__header-text { color: #a9aeb1 !important; }",
      });
      await expect(expectTextContrastInEachState(page)).rejects.toThrow(
        /"An official website of the United States government" must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the default story's chevron is drawn in base-light (#a9aeb1),
   * a gray close to the banner's background.
   * Expected: the icon contrast check rejects the faint chevron.
   */
  test(
    "[BN-V03] A faint chevron fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button::after { background-color: #a9aeb1 !important; }",
      });
      await expect(expectIconsContrast(page)).rejects.toThrow(
        /Chevron contrast/,
      );
    },
  );

  /**
   * Scenario: the default story's open mobile button loses its close icon.
   * Expected: the icon contrast check rejects the close icon that is not
   * painted.
   */
  test(
    "[BN-V03-mobile] A missing close icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          '.usa-banner__button[aria-expanded="true"]::after { display: none !important; }',
      });
      await expect(expectIconsContrast(page)).rejects.toThrow(
        /Close icon must be painted/,
      );
    },
  );

  /**
   * Scenario: the default story's button loses its underline.
   * Expected: the underline check rejects the bare idle text.
   */
  test(
    "[BN-V05] Action text without an underline fails the underline check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button-text { text-decoration: none !important; }",
      });
      await expect(expectUnderlinedInEachState(page)).rejects.toThrow(
        /Here’s how you know idle must paint an underline/,
      );
    },
  );

  /**
   * Scenario: the default story's button loses its underline only while
   * focused.
   * Expected: the underline check rejects the bare focused text, which the
   * focus ring alone would otherwise underline.
   */
  test(
    "[BN-V05] Action text that drops its underline on focus fails the underline check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button:focus .usa-banner__button-text { text-decoration: none !important; }",
      });
      await expect(expectUnderlinedInEachState(page)).rejects.toThrow(
        /Here’s how you know focused must paint an underline/,
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: on a 320px wide screen, the default story's open button
   * draws its close icon's square inside the focus outline, 4px in from the
   * button's edge.
   * Expected: the focus ring check accepts the open button, so its failure
   * on the shipped square is the square's placement.
   */
  test(
    "[BN-V01-mobile] A close icon square inside the ring passes the focus ring check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          '.usa-banner__button[aria-expanded="true"]::before { top: 4px !important; right: 4px !important; bottom: 4px !important; height: auto !important; width: 40px !important; }',
      });
      await expectRingOpen(page);
    },
  );

  /**
   * Scenario: the default story's focus ring is drawn in blue-warm-70v
   * (#1a4480) instead of blue-40v.
   * Expected: the ring contrast check accepts the darker ring, so its failure
   * on the shipped ring is the ring's color.
   */
  test(
    "[BN-V04] A dark focus ring passes the ring contrast check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button:focus { outline-color: #1a4480 !important; }",
      });
      await expectRingContrast(page);
    },
  );

  /**
   * Scenario: the default story's mobile focus ring is drawn in
   * blue-warm-70v (#1a4480) instead of blue-40v.
   * Expected: the ring contrast check accepts the darker ring inside the
   * full-width button.
   */
  test(
    "[BN-V04-mobile] A dark mobile focus ring passes the ring contrast check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button:focus { outline-color: #1a4480 !important; }",
      });
      await expectRingContrast(page);
    },
  );
});
