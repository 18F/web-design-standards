import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { titles } from "#components/usa-accordion/assertions.mjs";
import {
  expectAccordionButtonSpeech,
  expectStateChangeSpeech,
} from "#components/usa-accordion/speech.mjs";

/**
 * The focused accordion button, identified by the panel it controls, and every
 * button's expanded state with its panel's visibility.
 */
const accordionState = () => {
  const buttons = [...document.querySelectorAll(".usa-accordion__button")];
  return {
    documentFocused: document.hasFocus(),
    focused: document.activeElement.getAttribute("aria-controls"),
    panels: buttons.map((button) => {
      const panel = document.getElementById(
        button.getAttribute("aria-controls"),
      );
      return {
        expanded: button.getAttribute("aria-expanded"),
        visible: panel.checkVisibility(),
      };
    }),
  };
};

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-accordion",
});

/**
 * Exactly the panels at the `open` indices are expanded and shown, with focus
 * on the button that controls `focused`.
 */
async function expectAccordionState(focused, open) {
  expect(await reader.evaluate(accordionState), "Accordion state").toEqual({
    documentFocused: true,
    focused,
    panels: titles.map((_, index) => ({
      expanded: String(open.includes(index)),
      visible: open.includes(index),
    })),
  });
}

/**
 * Press `key` on the focused button and prove it activated exactly that button
 * with one trusted click. NVDA browse mode does not pass Enter or Space
 * through as keys: it runs the button's default action, which the browser
 * delivers as a trusted click. A native button in Safari with VoiceOver also
 * turns Enter or Space into a trusted click, so one probe fits both readers.
 * Observes activation without handling or cancelling it.
 */
async function pressObservedActivation(key, controls) {
  expect(
    await reader.evaluate(() =>
      document.activeElement.getAttribute("aria-controls"),
    ),
    "Focused button's panel",
  ).toBe(controls);
  await reader.evaluate(() => {
    window.accordionClicks = [];
    document.addEventListener(
      "click",
      (event) => {
        const button = event.target.closest(".usa-accordion__button");
        if (button)
          window.accordionClicks.push({
            controls: button.getAttribute("aria-controls"),
            trusted: event.isTrusted,
          });
      },
      { capture: true },
    );
  });
  const speech = await reader.press(key);
  expect(await reader.evaluate(() => window.accordionClicks), "Clicks").toEqual(
    [{ controls, trusted: true }],
  );
  return speech;
}

/**
 * Scenario: Tab from the sentinel to the first button, whose panel is open.
 * Expected: the reader speaks First Amendment, a button role and expanded,
 * and that button holds focus with only its panel shown.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
 */
async function expectTabAnnouncesOpenButton() {
  const speech = await reader.press("Tab");
  await expectAccordionState("a1", [0]);
  expectAccordionButtonSpeech(speech, titles[0], "expanded");
}

/**
 * Scenario: Tab to the collapsed second button, then press Enter.
 * Expected: Tab speaks Second Amendment, a button role and collapsed; Enter
 * activates that button with one trusted click, opens its panel, closes the
 * first and the reader speaks expanded.
 */
async function expectEnterAnnouncesExpanded() {
  await reader.press("Tab");
  const speech = await reader.press("Tab");
  await expectAccordionState("a2", [0]);
  expectAccordionButtonSpeech(speech, titles[1], "collapsed");
  const change = await pressObservedActivation("Enter", "a2");
  await expectAccordionState("a2", [1]);
  expectStateChangeSpeech(change, titles[1], "expanded");
}

/**
 * Scenario: Tab to the open first button, then press Space.
 * Expected: Tab speaks its name, role and expanded state; Space activates
 * that button with one trusted click, closes its panel and the reader speaks
 * collapsed.
 */
async function expectSpaceAnnouncesCollapsed() {
  const speech = await reader.press("Tab");
  await expectAccordionState("a1", [0]);
  expectAccordionButtonSpeech(speech, titles[0], "expanded");
  const change = await pressObservedActivation("Space", "a1");
  await expectAccordionState("a1", []);
  expectStateChangeSpeech(change, titles[0], "collapsed");
}

describe("default variant", () => {
  test("[AC-N01] Tab announces the open button's name, role and expanded state", async () => {
    await openVariant("default");
    await expectTabAnnouncesOpenButton();
  });

  test("[AC-N02] Enter on a collapsed button announces expanded", async () => {
    await openVariant("default");
    await expectEnterAnnouncesExpanded();
  });

  test("[AC-N03] Space on an open button announces collapsed", async () => {
    await openVariant("default");
    await expectSpaceAnnouncesCollapsed();
  });
});
