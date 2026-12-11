import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-button/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { tabToLabel } from "#support/native/tab-walk.mjs";
import {
  ariaDisabledLabel,
  disabledLabel,
  expectControlSpeech,
  speechNaming,
} from "#components/usa-button/speech.mjs";

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-button",
});

const focusState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.textContent.trim() ?? null,
});

/**
 * The demo labels its disabled buttons "Disabled" and "aria-disabled", the
 * words a reader uses for the state itself, so the state could not be told
 * apart from the name. Test-only content seed; no attribute changes.
 */
const relabelDisabledButtons = (labels) =>
  reader.evaluate(({ disabled, ariaDisabled }) => {
    const byText = (text) =>
      [...document.querySelectorAll(".usa-button")].find(
        (element) => element.textContent.trim() === text,
      );
    byText("Disabled").textContent = disabled;
    byText("aria-disabled").textContent = ariaDisabled;
  }, labels);

/**
 * Tab from the sentinel until focus reaches `label`, returning that Tab's
 * speech. Native disabled buttons are skipped by the browser. Failures list
 * each Tab's speech and focus.
 */
const tabTo = (label) => tabToLabel(reader, label, { limit: 8, focusState });

/**
 * Move the reader cursor from the sentinel until it speaks `label`, at most
 * 12 steps, and return the speech that names it.
 */
async function browseTo(label) {
  const naming = (steps) => {
    const speech = speechNaming(steps, label);
    return { reached: Boolean(speech), speech };
  };
  const reading = await readUntil(reader, naming, { limit: 12 });
  if (!reading.reached)
    return expect.fail(
      `Reader cursor did not reach ${label}: ${JSON.stringify(reading.steps)}`,
    );
  return reading.speech;
}

describe("default variant", () => {
  /**
   * Scenario: Tab from the control before the demo onto the first button.
   * Expected: the reader speaks the visible label and the button role, and
   * no unavailable state.
   */
  test("[BT-N01] Tab announces the button's label and button role", async () => {
    await openVariant("default");
    expectControlSpeech(await tabTo("Default"), "Default", "button");
  });

  /**
   * Scenario: Tab past the enabled buttons onto the aria-disabled button,
   * which stays focusable.
   * Expected: the reader speaks its label, the button role and that it is
   * unavailable.
   */
  test("[BT-N03] Tab announces an aria-disabled button as unavailable", async () => {
    await openVariant("default");
    await relabelDisabledButtons({
      disabled: disabledLabel,
      ariaDisabled: ariaDisabledLabel,
    });
    expectControlSpeech(
      await tabTo(ariaDisabledLabel),
      ariaDisabledLabel,
      "button",
      { disabled: true },
    );
  });

  /**
   * Scenario: move the reader cursor onto the native disabled button, which
   * Tab skips.
   * Expected: the reader speaks its label, the button role and that it is
   * unavailable, and keyboard focus does not move onto it.
   */
  test("[BT-N04] Browse navigation announces a disabled button as unavailable", async () => {
    await openVariant("default");
    await relabelDisabledButtons({
      disabled: disabledLabel,
      ariaDisabled: ariaDisabledLabel,
    });
    expectControlSpeech(
      await browseTo(disabledLabel),
      disabledLabel,
      "button",
      {
        disabled: true,
      },
    );
    expect((await reader.evaluate(focusState)).focused).not.toBe(disabledLabel);
  });
});

describe("links variant", () => {
  /**
   * Scenario: move the reader cursor from the control before the demo onto
   * the first link styled as a button. The keyboard tests cover Tab reaching
   * link buttons in every browser.
   * Expected: the reader speaks the visible label and the link role, not a
   * button role, and no unavailable state.
   */
  test("[BT-N02] Browse navigation announces a button-styled link's label and link role", async () => {
    await openVariant("links");
    expectControlSpeech(await browseTo("Default"), "Default", "link");
  });
});
