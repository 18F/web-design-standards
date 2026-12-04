import { describe, expect, test } from "vitest";
import {
  probeAlerts,
  reviewErrors,
  startFixtureServer,
} from "#components/usa-text-input/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { speaksName } from "#support/native/speech.mjs";
import {
  input,
  shippedError,
  textarea,
} from "#components/usa-text-input/fields.mjs";
import {
  expectErrorSpeech,
  expectFieldSpeech,
} from "#components/usa-text-input/speech.mjs";

const sentinelId = "before-text-input";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId,
});

/** Runs in the page: real document focus and the alerts the probe shows. */
const probeState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.id ?? null,
  alerts: [...document.querySelectorAll('[role="alert"]')].map(
    (alert) => alert.textContent,
  ),
});

/** Where focus is, what the field holds and how many errors are shown. */
const fieldState = (id) => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.id ?? null,
  value: document.getElementById(id).value,
  errors: document.querySelectorAll(".usa-error-message").length,
});

/**
 * Expects the page focused on `field`, holding `value`, with `errors` error
 * messages shown, reporting the reader context of `speech` on failure.
 */
async function expectFieldState(speech, field, { value = "", errors = 0 }) {
  await expectAfter(reader, speech, `focus on ${field.id}`, async () =>
    expect(
      await reader.evaluate(fieldState, field.id),
      `${field.id} state`,
    ).toEqual({
      documentFocused: true,
      focused: field.id,
      value,
      errors,
    }),
  );
}

/**
 * Presses Tab once more and expects focus on the empty `field`, then returns
 * that Tab's speech.
 */
async function tabToFieldWithReader(field, errors = 0) {
  const speech = await reader.press("Tab");
  await expectFieldState(speech, field, { errors });
  return speech;
}

/**
 * Expects `speech` to carry the label of `field`, an edit role and any of
 * `options` (`value`, `disabled`, `errorText`), with the reader context on
 * failure.
 */
async function expectSpeechOnField(speech, field, options = {}) {
  const extras = [
    options.value && `"${options.value}" once`,
    options.errorText && `"${options.errorText}"`,
    options.disabled && "an unavailable state",
  ].filter(Boolean);
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${field.label}", an edit role${extras.map((extra) => `, ${extra}`).join("")}`,
    () => expectFieldSpeech(speech, field, options),
  );
}

/**
 * The review form inserts the input's and the textarea's error alerts in one
 * submit, and VoiceOver's phrase log has held only the second. This probe
 * inserts two bare alerts at once, without USWDS markup, to show whether the
 * reader or the capture loses the first before the form is judged.
 */
describe("plain HTML probe", () => {
  /**
   * VoiceOver's log keeps only the second of two alerts inserted at once,
   * on this plain page too (`TI-VOICEOVER-SECOND-ALERT-ONLY`).
   * Scenario: Tab from the sentinel to "Show two probe alerts" and press
   * Enter, which appends two elements with the alert role in one click
   * without moving focus.
   * Expected: focus stays on the button with both alerts shown, and the
   * Enter capture speaks both alerts' texts.
   */
  test(
    "[TI-N00] Two plain alerts inserted at once are both announced while focus stays on their button",
    { tags: ["prerequisite", "TI-VOICEOVER-SECOND-ALERT-ONLY"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite`);
      const tabSpeech = await reader.press("Tab");
      await expectAfter(
        reader,
        tabSpeech,
        "focus on the probe button",
        async () =>
          expect(await reader.evaluate(probeState), "Probe state").toEqual({
            documentFocused: true,
            focused: "probe-alerts-button",
            alerts: [],
          }),
      );
      const speech = await reader.press("Enter");
      await expectAfter(
        reader,
        speech,
        "focus to stay on the probe button with both alerts shown",
        async () =>
          expect(await reader.evaluate(probeState), "Probe state").toEqual({
            documentFocused: true,
            focused: "probe-alerts-button",
            alerts: [probeAlerts.first, probeAlerts.second],
          }),
      );
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${probeAlerts.first}" and "${probeAlerts.second}"`,
        () => {
          const context = `Speech: ${JSON.stringify(speech)}`;
          expect(
            speaksName(speech, probeAlerts.first),
            `${context} must speak the first alert`,
          ).toBe(true);
          expect(
            speaksName(speech, probeAlerts.second),
            `${context} must speak the second alert`,
          ).toBe(true);
        },
      );
    },
  );
});

describe("default variant", () => {
  test("[TI-N01] Tab into each field announces its label and an edit role", async () => {
    await open("default");
    await expectSpeechOnField(await tabToFieldWithReader(input), input);
    await expectSpeechOnField(await tabToFieldWithReader(textarea), textarea);
  });

  /**
   * The text is put in the input with an input event, then Shift+Tab to the
   * sentinel and Tab back, so the return speech carries the value on its own.
   */
  test("[TI-N02] Returning to the filled input announces its label and its text once", async () => {
    await open("default");
    await tabToFieldWithReader(input);
    await reader.evaluate(
      ({ id, value }) => {
        const element = document.getElementById(id);
        element.value = value;
        element.dispatchEvent(new Event("input", { bubbles: true }));
      },
      { id: input.id, value: input.text },
    );
    const back = await reader.press("Shift+Tab");
    await expectAfter(reader, back, `focus on ${sentinelId}`, async () =>
      expect(
        await reader.evaluate(() => document.activeElement.id),
        "Focused element id",
      ).toBe(sentinelId),
    );
    const speech = await reader.press("Tab");
    await expectFieldState(speech, input, { value: input.text });
    await expectSpeechOnField(speech, input, { value: input.text });
  });
});

describe("aria-disabled variant", () => {
  test("[TI-N03] Tab into each aria-disabled field announces it as unavailable", async () => {
    await open("aria-disabled");
    await expectSpeechOnField(await tabToFieldWithReader(input), input, {
      disabled: true,
    });
    await expectSpeechOnField(await tabToFieldWithReader(textarea), textarea, {
      disabled: true,
    });
  });
});

describe("error variant", () => {
  /**
   * Scenario: Tab from the sentinel to the error story's input, then to its
   * textarea. Each names its "Helpful error message" in aria-describedby.
   * Expected: each Tab's speech carries the field's label, an edit role and
   * "Helpful error message".
   */
  test(
    "[TI-N04] Tab into each field in error announces its label and its error message",
    { tags: ["TI-ERROR-DESCRIPTION-MISSING"] },
    async () => {
      await open("error");
      await expectSpeechOnField(await tabToFieldWithReader(input, 2), input, {
        errorText: shippedError,
      });
      await expectSpeechOnField(
        await tabToFieldWithReader(textarea, 2),
        textarea,
        { errorText: shippedError },
      );
    },
  );
});

describe("consumer review example", () => {
  /**
   * The submit inserts the input's and the textarea's alerts in one task,
   * and VoiceOver's log keeps only the second, on the plain probe too
   * (`TI-VOICEOVER-SECOND-ALERT-ONLY`).
   * Scenario: Tab from the sentinel into the review form's blank input and
   * press Enter. The consumer's submit inserts an alert before each blank
   * field, the input's first, marks both invalid and keeps focus in the
   * input.
   * Expected: focus stays in the input with both errors shown, and the Enter
   * capture speaks the input's own error.
   */
  test(
    "[TI-N05] Enter in the blank input announces the inserted error and focus stays there",
    {
      timeout: validationTestTimeout,
      tags: ["TI-VOICEOVER-SECOND-ALERT-ONLY"],
    },
    async () => {
      await open("review");
      await tabToFieldWithReader(input);
      const speech = await reader.press("Enter");
      await expectFieldState(speech, input, { errors: 2 });
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${reviewErrors[input.id]}"`,
        () => expectErrorSpeech(speech, reviewErrors[input.id]),
      );
    },
  );
});
