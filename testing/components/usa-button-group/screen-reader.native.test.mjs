import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { tabToLabel } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  announcesListOf,
  expectControlSpeech,
  expectCurrentSpeech,
  speechNaming,
} from "#components/usa-button-group/speech.mjs";

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-button-group",
});

const focusState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.textContent.trim() ?? null,
});

/**
 * Tab on from wherever focus is until it reaches the first control labelled
 * `label`, returning that Tab's speech. Native disabled buttons are skipped
 * by the browser. Failures list each Tab's speech and focus.
 */
const tabTo = (label) => tabToLabel(reader, label, { limit: 8, focusState });

/**
 * Move the reader cursor from the sentinel until it speaks `label`, at most
 * 12 steps, and return every step taken. Both browsed stories open with the
 * Back link. VoiceOver can present a list as a group the cursor must enter:
 * when a step speaks something before Back, the cursor interacts once. NVDA
 * has no such step.
 */
async function browseSteps(label) {
  const reading = await readUntil(
    reader,
    (steps) => ({ reached: Boolean(speechNaming(steps, label)) }),
    {
      limit: 12,
      awaits: (steps) =>
        steps.at(-1).some((spoken) => spoken.trim()) &&
        !speechNaming(steps, "Back"),
    },
  );
  if (!reading.reached)
    return expect.fail(
      `Reader cursor did not reach ${label}: ${JSON.stringify(reading.steps)}`,
    );
  return reading.steps;
}

describe("default variant", () => {
  /**
   * Scenario: Tab from the control before the group onto the Back link, then
   * onto the Continue button.
   * Expected: the reader speaks each visible label with its own role, link
   * for Back and button for Continue, and no unavailable state.
   */
  test("[BG-N01] Tab announces each control's label and role", async () => {
    await openVariant("default");
    expectControlSpeech(await tabTo("Back"), "Back", "link");
    expectControlSpeech(await tabTo("Continue"), "Continue", "button");
  });

  /**
   * Scenario: move the reader cursor from the control before the group
   * through its two controls.
   * Expected: on the way the reader announces a list of two items, so
   * listeners know how many controls the group holds.
   */
  test(
    "[BG-N02] Browse navigation announces the group as a list of two items",
    { tags: ["LS-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await openVariant("default");
      const steps = await browseSteps("Continue");
      await expectAfter(
        reader,
        steps.at(-1),
        "the reader cursor to have read the group's two controls",
        () =>
          expect(
            announcesListOf(steps.flat(), 2),
            `The reader must announce a list of two items. Steps: ${JSON.stringify(steps)}`,
          ).toBe(true),
      );
    },
  );
});

describe("aria-disabled configuration", () => {
  /**
   * Scenario: Tab past the Back link onto the aria-disabled Continue button,
   * which stays focusable.
   * Expected: the reader speaks its label, the button role and that it is
   * unavailable.
   */
  test("[BG-N03] Tab announces an aria-disabled button as unavailable", async () => {
    await openVariant("aria-disabled");
    expectControlSpeech(await tabTo("Continue"), "Continue", "button", {
      disabled: true,
    });
  });
});

describe("disabled configuration", () => {
  /**
   * Scenario: move the reader cursor onto the native disabled Continue
   * button, which Tab skips.
   * Expected: the reader speaks its label, the button role and that it is
   * unavailable, and keyboard focus does not move onto it.
   */
  test("[BG-N04] Browse navigation announces a disabled button as unavailable", async () => {
    await openVariant("disabled");
    const steps = await browseSteps("Continue");
    expectControlSpeech(speechNaming(steps, "Continue"), "Continue", "button", {
      disabled: true,
    });
    expect((await reader.evaluate(focusState)).focused).not.toBe("Continue");
  });
});

describe("segmented variant", () => {
  /**
   * Scenario: Tab from the control before the groups onto the first group's
   * Map segment, the one filled to show it is chosen.
   * Expected: the reader speaks Map, the button role and that it is pressed,
   * selected or current, as sighted users see from its fill.
   */
  test(
    "[BG-N05] Tab announces the filled segment as the current choice",
    { tags: ["BG-CURRENT-STATE-MISSING"] },
    async () => {
      await openVariant("segmented");
      const speech = await tabTo("Map");
      expectControlSpeech(speech, "Map", "button");
      expectCurrentSpeech(speech, "Map");
    },
  );
});
