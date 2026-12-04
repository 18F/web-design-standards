import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-language-selector/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  expectDisclosureButtonSpeech,
  expectDisclosureStateChangeSpeech,
} from "#support/native/speech.mjs";
import { linkNames } from "#components/usa-language-selector/assertions.mjs";
import {
  expectLanguageLinkSpeech,
  languagesButton,
} from "#components/usa-language-selector/speech.mjs";

/**
 * The Languages button's focus and expanded state with its list's hidden
 * state, and the focused link's text. Serialized into the browser: no
 * references outside the function.
 */
const selectorState = () => {
  const button = [
    ...document.querySelectorAll(".usa-language-container button"),
  ].find((element) => element.checkVisibility());
  const list = document.getElementById(button.getAttribute("aria-controls"));
  const focused = document.activeElement;
  return {
    documentFocused: document.hasFocus(),
    buttonFocused: focused === button,
    focusedLink: focused.closest("a")
      ? focused.textContent.trim().replace(/\s+/g, " ")
      : null,
    expanded: button.getAttribute("aria-expanded"),
    listHidden: list.hidden,
  };
};

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-language-selector",
});

const closedOnButton = {
  documentFocused: true,
  buttonFocused: true,
  focusedLink: null,
  expanded: "false",
  listHidden: true,
};
const openOnButton = { ...closedOnButton, expanded: "true", listHidden: false };

async function expectSelectorState(expected) {
  expect(
    await reader.evaluate(selectorState),
    "Language selector state",
  ).toEqual(expected);
}

/**
 * Press `key` on the focused button and prove it activated the button with
 * one trusted click. NVDA browse mode runs the button's default action and
 * VoiceOver in Safari turns the key into a click, which the browser delivers
 * as a trusted click in both. Observes activation without handling or
 * cancelling it. The observer is installed once per page, so a second press
 * on the same page records its click once.
 */
async function pressObservedActivation(key) {
  await reader.evaluate(() => {
    window.languageClicks = [];
    if (window.languageClickObserver) return;
    window.languageClickObserver = true;
    document.addEventListener(
      "click",
      (event) => {
        if (event.target.closest(".usa-language__link"))
          window.languageClicks.push({ trusted: event.isTrusted });
      },
      { capture: true },
    );
  });
  const speech = await reader.press(key);
  expect(
    await reader.evaluate(() => window.languageClicks),
    "Button clicks",
  ).toEqual([{ trusted: true }]);
  return speech;
}

/**
 * Scenario: Tab from the sentinel to the Languages button.
 * Expected: the button holds focus with its list closed, and the reader
 * speaks Languages, a button role and collapsed.
 */
async function expectTabAnnouncesCollapsed() {
  const speech = await reader.press("Tab");
  await expectSelectorState(closedOnButton);
  await expectAfter(reader, speech, "Languages, button, collapsed", () =>
    expectDisclosureButtonSpeech(speech, "collapsed", languagesButton),
  );
}

/** Tab to the button and open its list with Space. */
async function openWithSpace() {
  await reader.press("Tab");
  await expectSelectorState(closedOnButton);
  const speech = await pressObservedActivation("Space");
  await expectSelectorState(openOnButton);
  return speech;
}

/**
 * Scenario: Tab to the Languages button and press Space.
 * Expected: Space activates the button with one trusted click, opens the
 * list with focus kept on the button, and the reader speaks expanded.
 */
async function expectSpaceAnnouncesExpanded() {
  const speech = await openWithSpace();
  await expectAfter(reader, speech, "expanded", () =>
    expectDisclosureStateChangeSpeech(speech, "expanded", languagesButton),
  );
}

/**
 * Scenario: open the list with Space, then Tab.
 * Expected: focus moves to the first language link and the reader speaks
 * its English name, Arabic, and a link role.
 */
async function expectTabAnnouncesFirstLink() {
  await openWithSpace();
  const speech = await reader.press("Tab");
  expect(
    await reader.evaluate(selectorState),
    "Language selector state",
  ).toEqual({
    ...openOnButton,
    buttonFocused: false,
    focusedLink: linkNames[0],
  });
  await expectAfter(reader, speech, "Arabic, link", () =>
    expectLanguageLinkSpeech(speech, "Arabic"),
  );
}

/**
 * Scenario: open the list with Space, then press Space again.
 * Expected: the second Space activates the button with one trusted click,
 * closes the list with focus kept on the button, and the reader speaks
 * collapsed. The opening speech is failure context only.
 */
async function expectSpaceAnnouncesCollapsed() {
  const expanding = await openWithSpace();
  const speech = await pressObservedActivation("Space");
  await expectSelectorState(closedOnButton);
  await expectAfter(
    reader,
    speech,
    `collapsed (after ${JSON.stringify(expanding)})`,
    () =>
      expectDisclosureStateChangeSpeech(speech, "collapsed", languagesButton),
  );
}

describe("three-or-more variant", () => {
  test("[LN-N01] Tab announces the button's name, role and collapsed state", async () => {
    await open("three-or-more");
    await expectTabAnnouncesCollapsed();
  });

  test("[LN-N02] Space on the collapsed button announces expanded", async () => {
    await open("three-or-more");
    await expectSpaceAnnouncesExpanded();
  });

  test("[LN-N03] Tab from the open button announces the first language link", async () => {
    await open("three-or-more");
    await expectTabAnnouncesFirstLink();
  });

  test("[LN-N04] Space on the expanded button announces collapsed", async () => {
    await open("three-or-more");
    await expectSpaceAnnouncesCollapsed();
  });
});
