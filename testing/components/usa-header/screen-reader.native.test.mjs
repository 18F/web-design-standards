import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-header/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { tabToSelector } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize, speaksName } from "#support/native/speech.mjs";
import { headerExpandedState } from "#components/usa-header/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the stock build shows the desktop header. `breakpoint=wide`
// raises the header breakpoint to 1400px to show the menu button and panel.
const buttonRole = /\bbutton\b/;

// Serialized into the browser: no references outside the function.
const controlState = (selector) => {
  const control = document.querySelector(selector);
  const controlled = document.getElementById(
    control.getAttribute("aria-controls") ?? "",
  );
  return {
    focused: document.activeElement === control,
    expanded: control.getAttribute("aria-expanded"),
    controlledHidden: controlled ? controlled.hidden : null,
  };
};
const panelState = () => ({
  closeFocused: document.activeElement.matches(".usa-nav__close"),
  menuFocused: document.activeElement.matches(".usa-menu-btn"),
  open: document.querySelector(".usa-nav").classList.contains("is-visible"),
});

const { reader, open: openHeader } = useNativeReader(
  () => startFixtureServer({ wideBreakpoint: true }),
  { sentinelId: "before-header" },
);

// Presses Tab until focus reaches `selector` and returns that press's speech.
// Both browsers Tab to the site title link first; Safari through the
// driver's Option+Tab.
const tabTo = (selector) => tabToSelector(reader, selector, { limit: 3 });

// Failure context for a state change: its speech, the speech the settle
// before the press discarded, the VoiceOver cursor's item afterwards and any
// earlier captures. After a silent settle Guidepup can repeat the previous
// phrase, so the settle is context, not proof of late speech.
const speechContext = (speech, earlier = {}) =>
  JSON.stringify({
    speech,
    settledBefore: reader.settledBefore(speech),
    cursorAfter: reader.cursorAfter(speech),
    ...earlier,
  });

// One command's speech names the control as whole words and calls it a
// button.
async function expectButtonSpeech(speech, name) {
  await expectAfter(
    reader,
    speech,
    `the reader to name "${name}" as a button`,
    () => {
      expect(
        speaksName(speech, name),
        `speech names "${name}" as whole words`,
      ).toBe(true);
      expect(normalize(speech.join(" "))).toMatch(buttonRole);
    },
  );
}

const firstSubmenuButton = ".usa-nav__primary > li:first-child > button";

describe("default variant", () => {
  test("[HD-N01] A submenu button announces its name, role and collapsed state, and Space announces expanded", async () => {
    await openHeader({ variant: "default" });
    const speech = await tabTo(firstSubmenuButton);
    expect(await reader.evaluate(controlState, firstSubmenuButton)).toEqual({
      focused: true,
      expanded: "false",
      controlledHidden: true,
    });
    await expectButtonSpeech(speech, "<Current section>");
    expect(
      headerExpandedState(speech, "<Current section>"),
      JSON.stringify(speech),
    ).toEqual(["collapsed"]);

    const expanding = await reader.press("Space");
    expect(await reader.evaluate(controlState, firstSubmenuButton)).toEqual({
      focused: true,
      expanded: "true",
      controlledHidden: false,
    });
    expect(
      headerExpandedState(expanding, "<Current section>"),
      speechContext(expanding),
    ).toEqual(["expanded"]);
  });

  // One toggle is asserted per test, as in the accordion suite. The Space
  // that opens the submenu is setup: its speech is kept only as failure
  // context for the collapse.
  test("[HD-N01] Space on an expanded submenu button announces collapsed", async () => {
    await openHeader({ variant: "default" });
    await tabTo(firstSubmenuButton);
    const expanding = await reader.press("Space");
    expect(await reader.evaluate(controlState, firstSubmenuButton)).toEqual({
      focused: true,
      expanded: "true",
      controlledHidden: false,
    });

    const collapsing = await reader.press("Space");
    expect(await reader.evaluate(controlState, firstSubmenuButton)).toEqual({
      focused: true,
      expanded: "false",
      controlledHidden: true,
    });
    expect(
      headerExpandedState(collapsing, "<Current section>"),
      speechContext(collapsing, { expanding }),
    ).toEqual(["collapsed"]);
  });

  // The opening announcement is its own test so a reader that stays silent
  // on it still gets the focus moves and the closing announcement checked.
  test("[HD-N02] Space on the menu button opens the panel on its Close button, and Close returns to the menu button", async () => {
    await openHeader({ variant: "default", breakpoint: "wide" });
    await expectButtonSpeech(await tabTo(".usa-menu-btn"), "Menu");

    await reader.press("Space");
    expect(await reader.evaluate(panelState)).toEqual({
      closeFocused: true,
      menuFocused: false,
      open: true,
    });

    const closing = await reader.press("Space");
    expect(await reader.evaluate(panelState)).toEqual({
      closeFocused: false,
      menuFocused: true,
      open: false,
    });
    await expectButtonSpeech(closing, "Menu");
  });

  /**
   * Scenario: at the screen reader's window size, open the default header
   * built with the widescreen breakpoint, Tab to the menu button and press
   * Space, capturing the speech.
   * Expected: the panel is open with focus on its Close button, and the
   * screen reader announces "Close" and its button role.
   */
  test(
    "[HD-N02] Opening the panel with Space announces its Close button",
    { tags: ["HD-VOICEOVER-MENU-SILENT"] },
    async () => {
      await openHeader({ variant: "default", breakpoint: "wide" });
      await tabTo(".usa-menu-btn");

      const opening = await reader.press("Space");
      expect(await reader.evaluate(panelState)).toEqual({
        closeFocused: true,
        menuFocused: false,
        open: true,
      });
      await expectButtonSpeech(opening, "Close");
    },
  );

  /**
   * Scenario: at the screen reader's window size, open the default header
   * built with the widescreen breakpoint and Tab to the menu button with the
   * panel closed, capturing the speech.
   * Expected: focus is on the menu button, the panel is closed, and the
   * screen reader announces "Menu", its button role and the state collapsed.
   */
  test(
    "[HD-N03] The menu button announces that its panel is collapsed",
    { tags: ["HD-MENU-STATE-MISSING"] },
    async () => {
      await openHeader({ variant: "default", breakpoint: "wide" });
      const speech = await tabTo(".usa-menu-btn");
      expect(await reader.evaluate(panelState)).toEqual({
        closeFocused: false,
        menuFocused: true,
        open: false,
      });
      await expectButtonSpeech(speech, "Menu");
      expect(
        headerExpandedState(speech, "Menu"),
        JSON.stringify(speech),
      ).toEqual(["collapsed"]);
    },
  );
});
