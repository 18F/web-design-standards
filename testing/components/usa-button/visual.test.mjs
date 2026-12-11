import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import {
  expectDisabledLightnessDifference,
  insideEdgeColor,
  solidColors,
} from "#support/color.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { trimmedText } from "#support/text.mjs";
import {
  buttonNamed,
  disabledButtons,
  expectFocusRingContrastOnEachButton,
  expectFocusRingOnEachFocusableButton,
  expectOutlineStrokeInEachState,
  expectTextContrastInEachState,
  expectUnstyledUnderlinedInEachState,
} from "#components/usa-button/assertions.mjs";

const isUnstyled = (button) =>
  button.evaluate((element) =>
    element.classList.contains("usa-button--unstyled"),
  );

/**
 * Scenario: compare each disabled and aria-disabled button with the enabled
 * Default button of the same variant.
 * Expected: the label or the button body differs by at least 3:1 in
 * lightness, so the unavailable state does not rest on hue alone.
 */
async function expectDisabledButtonsDifferInLightness(page) {
  const enabled = buttonNamed(page, "Default");
  // An unstyled button has no body, so only its label can differ.
  const enabledColors = {
    text: (await solidColors(enabled)).foreground,
    ...((await isUnstyled(enabled))
      ? {}
      : { body: await insideEdgeColor(page, enabled) }),
  };
  const disabled = await disabledButtons(page).all();
  expect(disabled.length).toBeGreaterThan(0);
  for (const button of disabled)
    expectDisabledLightnessDifference(
      enabledColors,
      {
        text: (await solidColors(button)).foreground,
        ...(enabledColors.body
          ? { body: await insideEdgeColor(page, button) }
          : {}),
      },
      { description: `${await trimmedText(button)} and Default` },
    );
}

describe("default variant", () => {
  /**
   * Scenario: Tab from the control before the demo onto each focusable
   * button.
   * Expected: the button gains a painted focus ring in its ring color. The
   * Focus demo shows its ring before focus, so only focus is checked there.
   */
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectFocusRingOnEachFocusableButton(page);
  });

  /**
   * Scenario: at 320px, where the buttons stack, Tab onto each focusable
   * button.
   * Expected: every edge of each ring is painted, including where it crosses
   * the button below.
   */
  test(
    "[BT-V01] Keyboard focus paints a complete ring on each stacked button at 320px",
    { tags: ["BT-WRAP-FOCUS-OBSCURED"] },
    async ({ page, openButton }) => {
      await page.setViewportSize(narrowViewport);
      await openButton("default");
      await expectFocusRingOnEachFocusableButton(page, { complete: true });
    },
  );

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectFocusRingContrastOnEachButton(page);
  });

  /**
   * Scenario: sample each unstyled button idle, hovered, pressed and
   * keyboard-focused.
   * Expected: an underline spans the label, so the control is identifiable
   * without relying on its color.
   */
  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("secondary variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("accent-cool variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectUnstyledUnderlinedInEachState(page);
  });

  /**
   * Scenario: compare each disabled and aria-disabled button in the accent-cool
   * story with its enabled Default button.
   * Expected: the label or the button body differs by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue alone.
   */
  test(
    "[BT-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButton }) => {
      await openButton("accent-cool");
      await expectDisabledButtonsDifferInLightness(page);
    },
  );
});

describe("accent-warm variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectUnstyledUnderlinedInEachState(page);
  });

  /**
   * Scenario: compare each disabled and aria-disabled button in the accent-warm
   * story with its enabled Default button.
   * Expected: the label or the button body differs by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue alone.
   */
  test(
    "[BT-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButton }) => {
      await openButton("accent-warm");
      await expectDisabledButtonsDifferInLightness(page);
    },
  );
});

describe("base variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("outline variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("outline-inverse variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectUnstyledUnderlinedInEachState(page);
  });

  /**
   * Scenario: compare each disabled and aria-disabled button in the outline
   * inverse story with its enabled Default button.
   * Expected: the label or the button body differs by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue alone.
   */
  test(
    "[BT-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButton }) => {
      await openButton("outline-inverse");
      await expectDisabledButtonsDifferInLightness(page);
    },
  );
});

describe("big variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("unstyled variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectUnstyledUnderlinedInEachState(page);
  });

  /**
   * Scenario: compare each disabled and aria-disabled button in the unstyled
   * story with its enabled Default button.
   * Expected: the label or the button body differs by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue alone.
   */
  test(
    "[BT-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButton }) => {
      await openButton("unstyled");
      await expectDisabledButtonsDifferInLightness(page);
    },
  );
});

describe("icon variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("links variant", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectUnstyledUnderlinedInEachState(page);
  });

  test("[BT-V06] Disabled buttons differ from enabled ones in lightness", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectDisabledButtonsDifferInLightness(page);
  });
});

describe("consumer links outline-inverse example", () => {
  test("[BT-V01] Keyboard focus paints a visible ring on each focusable button", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectFocusRingOnEachFocusableButton(page);
  });

  test("[BT-V02] Enabled labels have at least 4.5:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectTextContrastInEachState(page);
  });

  test("[BT-V03] Outline strokes have at least 3:1 contrast in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectOutlineStrokeInEachState(page);
  });

  test("[BT-V04] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectFocusRingContrastOnEachButton(page);
  });

  test("[BT-V05] Unstyled buttons stay underlined in each state", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectUnstyledUnderlinedInEachState(page);
  });

  /**
   * Scenario: compare each disabled and aria-disabled link button in the
   * outline inverse links story with its enabled Default link button.
   * Expected: the label or the button body differs by at least 3:1 in
   * lightness, so the unavailable state does not rest on hue alone.
   */
  test(
    "[BT-V06] Disabled buttons differ from enabled ones in lightness",
    { tags: ["BT-DISABLED-COLOR-ONLY"] },
    async ({ page, openButton }) => {
      await openButton("links-outline-inverse");
      await expectDisabledButtonsDifferInLightness(page);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the default story's buttons lose their focus outline.
   * Expected: the focus ring check rejects the first focused button.
   */
  test("[BT-V01] A button without a focus ring fails the focus ring check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await page.addStyleTag({
      content: ".usa-button:focus { outline: none !important; }",
    });
    await expect(expectFocusRingOnEachFocusableButton(page)).rejects.toThrow(
      /focus ring (width|style)/,
    );
  });

  /**
   * Scenario: the default story's buttons get vertical margins, which the
   * complete ring check accepts, then lose their right margin.
   * Expected: the complete ring check rejects the Default button, whose right
   * ring edge the next button covers.
   */
  test("[BT-V01] A neighboring button painted over the ring fails the complete ring check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    // Vertical spacing clears the wrapped-ring overlap, so the check passes
    // until the horizontal margin is removed too.
    await page.addStyleTag({
      content: ".usa-button { margin-block: 0.5rem !important; }",
    });
    await expectFocusRingOnEachFocusableButton(page, { complete: true });
    await page.addStyleTag({
      content: ".usa-button { margin-right: 0 !important; }",
    });
    await expect(
      expectFocusRingOnEachFocusableButton(page, { complete: true }),
    ).rejects.toThrow(/Default right edge of the focus ring must be painted/);
  });

  /**
   * Scenario: the default story's labels are painted dark blue on the blue
   * fill.
   * Expected: the text contrast check rejects the idle Default label.
   */
  test("[BT-V02] A dark label on the blue fill fails the text contrast check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await page.addStyleTag({
      content: ".usa-button { color: rgb(26, 68, 128) !important; }",
    });
    await expect(expectTextContrastInEachState(page)).rejects.toThrow(
      /"Default" \(idle\) must contrast/,
    );
  });

  /**
   * Scenario: the outline story's stroke is painted pale gray.
   * Expected: the stroke contrast check rejects the idle Default stroke.
   */
  test("[BT-V03] A pale outline stroke fails the stroke contrast check", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await page.addStyleTag({
      content:
        ".usa-button--outline { box-shadow: inset 0 0 0 2px rgb(220, 224, 228) !important; }",
    });
    await expect(expectOutlineStrokeInEachState(page)).rejects.toThrow(
      /Default idle \w+ boundary/,
    );
  });

  /**
   * Scenario: the default story's focus ring is painted near white.
   * Expected: the ring contrast check rejects the Default focus ring.
   */
  test("[BT-V04] A near-white focus ring fails the ring contrast check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await page.addStyleTag({
      content:
        ".usa-button:focus { outline-color: rgb(250, 250, 250) !important; }",
    });
    await expect(expectFocusRingContrastOnEachButton(page)).rejects.toThrow(
      /Default \w+ focus ring/,
    );
  });

  /**
   * Scenario: the unstyled story's buttons lose their underline.
   * Expected: the unstyled check rejects the bare label.
   */
  test("[BT-V05] A button without its underline fails the unstyled check", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await page.addStyleTag({
      content: ".usa-button--unstyled { text-decoration: none !important; }",
    });
    await expect(expectUnstyledUnderlinedInEachState(page)).rejects.toThrow(
      /must paint an underline/,
    );
  });

  /**
   * Scenario: the default story's disabled buttons get a red fill and white
   * label, a change of hue with little change in lightness.
   * Expected: the lightness check rejects the disabled buttons.
   */
  test("[BT-V06] A disabled button that changes only hue fails the lightness check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await page.addStyleTag({
      content:
        '.usa-button:disabled, .usa-button[aria-disabled="true"] { background-color: rgb(190, 0, 0) !important; color: white !important; }',
    });
    await expect(expectDisabledButtonsDifferInLightness(page)).rejects.toThrow(
      /and Default must differ in lightness/,
    );
  });
});
