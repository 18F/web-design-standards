import { describe, expect, test } from "vitest";
import {
  probe,
  signupMessages,
  startFixtureServer,
} from "#components/usa-footer/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { tabStops } from "#components/usa-footer/footer.mjs";
import { validEmail } from "#components/usa-footer/signup.mjs";
import {
  fieldSpeech,
  focusState,
  speaksReply,
  tabToControl,
} from "#components/usa-footer/speech.mjs";

// The big footer's sign-up form sits after its 17 navigation links, so Tab
// from the before-control takes 18 presses to reach its field, more than fit
// in a VoiceOver test's time. These tests start at the after-control and
// press Shift+Tab back past the social and contact links instead. Safari
// reaches links through the driver's Option+Shift+Tab.

const signupField = "Your email address";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "after-footer",
});

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Presses Shift+Tab from the after-control `presses` times, until focus
 * reaches the control labeled `label`, and returns the last press's speech.
 */
const tabBackToControl = (presses, label) =>
  tabToControl(reader, presses, label, { key: "Shift+Tab" });

/**
 * Sets the focused field's value as typing would leave it, then presses
 * Enter and returns its speech, with the status message holding `reply` and
 * focus still in the field labeled `label`.
 */
async function submitFrom(label, reply) {
  await reader.evaluate((email) => {
    document.activeElement.value = email;
  }, validEmail);
  const speech = await reader.press("Enter");
  await expectAfter(
    reader,
    speech,
    `the status message to hold the reply with focus in "${label}"`,
    async () =>
      expect(await reader.evaluate(focusState)).toEqual({
        label,
        tag: "INPUT",
        value: validEmail,
        status: reply,
      }),
  );
  return speech;
}

/** The speech of submitting a form names its status message `reply`. */
async function expectReplySpeech(speech, reply) {
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${reply}"`,
    () =>
      expect(
        speaksReply(speech, reply),
        `Speech must hold the reply. Speech: ${JSON.stringify(speech)}`,
      ).toBe(true),
  );
}

/**
 * Presses Enter on the focused submit button of an empty form and expects
 * focus back in the field labeled `label`, announced with its label, edit
 * role, invalid state and the empty-address error.
 */
async function expectRejectedSubmitSpeech(label) {
  const speech = await reader.press("Enter");
  await expectAfter(
    reader,
    speech,
    `focus in "${label}" and the screen reader announcing its error`,
    async () => {
      expect(await reader.evaluate(focusState)).toMatchObject({
        label,
        tag: "INPUT",
      });
      expect(
        fieldSpeech(speech, label, signupMessages.empty),
        `Speech: ${JSON.stringify(speech)}`,
      ).toEqual({ error: true, label: true, states: ["edit", "invalid"] });
    },
  );
}

// Shift+Tab presses from the after-control back to the big footer's Sign up
// button, past its social and contact links, and to its field one further.
const stops = tabStops("signup");
const signupButtonPresses =
  stops.length - stops.findIndex(({ kind }) => kind === "submit");

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary status message and field
 * error without USWDS, so a failure on the sign-up example can be attributed
 * to the example or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: Shift+Tab from the after-control to "Probe address", fill in
   * an address and press Enter, capturing the speech.
   * Expected: focus stays in the field and the screen reader speaks the
   * reply the form writes into its status message.
   */
  test(
    "[FT-N00] A plain status message announces the reply to a submitted form",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabBackToControl(2, probe.field);
      const reply = signupMessages.thanks(validEmail);
      await expectReplySpeech(await submitFrom(probe.field, reply), reply);
    },
  );

  /**
   * Scenario: Shift+Tab from the after-control to "Probe submit" with the
   * field empty and press Enter, capturing the speech.
   * Expected: focus returns to "Probe address" and the screen reader speaks
   * its label, edit role, invalid state and the error.
   */
  test(
    "[FT-N00] A plain field returned to with an error announces the error",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabBackToControl(1, probe.submit);
      await expectRejectedSubmitSpeech(probe.field);
    },
  );
});

describe("consumer sign-up example", () => {
  test("[FT-N03] Signing up announces the reply in the status while focus stays in the field", async () => {
    await open("signup");
    await tabBackToControl(signupButtonPresses + 1, signupField);
    const reply = signupMessages.thanks(validEmail);
    await expectReplySpeech(await submitFrom(signupField, reply), reply);
  });

  test("[FT-N04] A rejected sign-up returns focus to the field and announces its error", async () => {
    await open("signup");
    await tabBackToControl(signupButtonPresses, "Sign up");
    await expectRejectedSubmitSpeech(signupField);
  });
});
