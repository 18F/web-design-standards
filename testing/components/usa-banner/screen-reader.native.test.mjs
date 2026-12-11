import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-banner/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  expectDisclosureButtonSpeech,
  expectDisclosureStateChangeSpeech,
} from "#support/native/speech.mjs";

/**
 * The banner's button for the shared disclosure speech checks: the default
 * story's name and the sentinels around the example.
 */
const bannerButton = {
  name: "Here’s how you know",
  otherNames: ["Before banner", "After banner"],
};

/**
 * The banner button's focus and expanded state with its guidance's hidden
 * state. Serialized into the browser: no references outside the function.
 */
const bannerState = () => {
  const button = document.querySelector("#banner-example .usa-banner__button");
  const guidance = document.getElementById(
    button.getAttribute("aria-controls"),
  );
  return {
    documentFocused: document.hasFocus(),
    buttonFocused: document.activeElement === button,
    expanded: button.getAttribute("aria-expanded"),
    guidanceHidden: guidance.hidden,
  };
};

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-banner",
});

const closedOnButton = {
  documentFocused: true,
  buttonFocused: true,
  expanded: "false",
  guidanceHidden: true,
};
const openOnButton = {
  ...closedOnButton,
  expanded: "true",
  guidanceHidden: false,
};

async function expectBannerState(expected) {
  expect(await reader.evaluate(bannerState), "Banner state").toEqual(expected);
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
    window.bannerClicks = [];
    if (window.bannerClickObserver) return;
    window.bannerClickObserver = true;
    document.addEventListener(
      "click",
      (event) => {
        if (event.target.closest(".usa-banner__button"))
          window.bannerClicks.push({ trusted: event.isTrusted });
      },
      { capture: true },
    );
  });
  const speech = await reader.press(key);
  expect(
    await reader.evaluate(() => window.bannerClicks),
    "Button clicks",
  ).toEqual([{ trusted: true }]);
  return speech;
}

/**
 * Scenario: Tab from the sentinel to the banner's button.
 * Expected: the button holds focus with its guidance closed, and the reader
 * speaks Here's how you know, a button role and collapsed.
 */
async function expectTabAnnouncesCollapsed() {
  const speech = await reader.press("Tab");
  await expectBannerState(closedOnButton);
  await expectAfter(
    reader,
    speech,
    "Here’s how you know, button, collapsed",
    () => expectDisclosureButtonSpeech(speech, "collapsed", bannerButton),
  );
}

/** Tab to the button and open its guidance with Space. */
async function openWithSpace() {
  await reader.press("Tab");
  await expectBannerState(closedOnButton);
  const speech = await pressObservedActivation("Space");
  await expectBannerState(openOnButton);
  return speech;
}

/**
 * Scenario: Tab to the banner's button and press Space.
 * Expected: Space activates the button with one trusted click, opens the
 * guidance with focus kept on the button, and the reader speaks expanded.
 */
async function expectSpaceAnnouncesExpanded() {
  const speech = await openWithSpace();
  await expectAfter(reader, speech, "expanded", () =>
    expectDisclosureStateChangeSpeech(speech, "expanded", bannerButton),
  );
}

/**
 * Scenario: open the guidance with Space, then press Space again.
 * Expected: the second Space activates the button with one trusted click,
 * closes the guidance with focus kept on the button, and the reader speaks
 * collapsed. The opening speech is failure context only.
 */
async function expectSpaceAnnouncesCollapsed() {
  const expanding = await openWithSpace();
  const speech = await pressObservedActivation("Space");
  await expectBannerState(closedOnButton);
  await expectAfter(
    reader,
    speech,
    `collapsed (after ${JSON.stringify(expanding)})`,
    () => expectDisclosureStateChangeSpeech(speech, "collapsed", bannerButton),
  );
}

describe("default variant", () => {
  test("[BN-N01] Tab announces the button's name, role and collapsed state", async () => {
    await open("default");
    await expectTabAnnouncesCollapsed();
  });

  test("[BN-N02] Space on the collapsed button announces expanded", async () => {
    await open("default");
    await expectSpaceAnnouncesExpanded();
  });

  test("[BN-N03] Space on the expanded button announces collapsed", async () => {
    await open("default");
    await expectSpaceAnnouncesCollapsed();
  });
});
