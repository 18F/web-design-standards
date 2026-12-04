import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { speaksEditRole } from "#support/native/speech.mjs";
import {
  speaksLabel,
  spokenSummaries,
} from "#components/usa-validation/speech.mjs";
import {
  code,
  comment,
  statusPause,
} from "#components/usa-validation/validation.mjs";

const readerLatency = 1300;
const statusListenWindow = statusPause + readerLatency;

/**
 * One character typed into each field: "1" meets the code's number
 * requirement but not its uppercase one, and "x" meets the comment's only
 * requirement. Both are plain keys on every keyboard layout the readers use.
 */
const typedKey = { [code.id]: "1", [comment.id]: "x" };

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-validation",
});

/** Whether `id` has focus, and its value. Serialized into the browser. */
const fieldState = (id) => {
  const field = document.getElementById(id);
  return {
    focused: document.hasFocus() && document.activeElement === field,
    value: field.value,
  };
};

/**
 * Tabs from the sentinel to `field`, the next tab stop, with native keys and
 * returns that Tab's speech.
 */
async function tabToFieldWithReader(field) {
  const speech = await reader.press("Tab");
  await expectAfter(
    reader,
    speech,
    `focus on the empty field "${field.label}"`,
    async () =>
      expect(await reader.evaluate(fieldState, field.id)).toEqual({
        focused: true,
        value: "",
      }),
  );
  return speech;
}

/**
 * Scenario: open `field`'s story and Tab from the sentinel onto the field.
 * Expected: the screen reader speaks the field's label as words of their
 * own, apart from the legend and heading that share its word, and an edit
 * role.
 */
async function expectTabAnnouncesField(field) {
  await open(field.variant);
  const speech = await tabToFieldWithReader(field);
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${field.label}" and an edit role`,
    () => {
      expect(speaksLabel(speech, field), "Speech must name the label").toBe(
        true,
      );
      expect(speaksEditRole(speech), "Speech must have an edit role").toBe(
        true,
      );
    },
  );
}

/**
 * Scenario: Tab onto the empty field and type one character inside one
 * capture held open for the 1000 ms pause plus reader latency.
 * Expected: focus stays in the field holding the character, and the screen
 * reader speaks the summary once, with each requirement's status for that
 * character and no other summary.
 */
async function expectTypingSpeaksStatus(field) {
  const key = typedKey[field.id];
  await open(field.variant);
  await tabToFieldWithReader(field);
  const speech = await reader.pressAndListen(key, statusListenWindow);
  expect(await reader.evaluate(fieldState, field.id)).toEqual({
    focused: true,
    value: key,
  });
  expect(
    spokenSummaries(speech, field),
    `Speech: ${JSON.stringify(speech)}`,
  ).toEqual([
    field.requirements.map(({ text, pattern }) => ({
      text,
      status: pattern.test(key) ? "complete" : "incomplete",
    })),
  ]);
}

describe("default variant", () => {
  test("[VL-N01] Tab into the field announces its label and an edit role", async () => {
    await expectTabAnnouncesField(code);
  });

  /**
   * index.js makes the polite status span the field's description too, and
   * NVDA read the summary twice after one key.
   * Scenario: Tab onto the empty code field and type "1", listening through
   * the 1000 ms pause and reader latency.
   * Expected: focus stays in the field, and the screen reader speaks the
   * summary once, uppercase incomplete and number complete.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-validation/src/index.js
   */
  test(
    "[VL-N02] Typing a character speaks each requirement's status after the pause, keeping focus",
    { tags: ["VL-STATUS-SPOKEN-TWICE"] },
    async () => {
      await expectTypingSpeaksStatus(code);
    },
  );
});

describe("textarea variant", () => {
  test("[VL-N01] Tab into the field announces its label and an edit role", async () => {
    await expectTabAnnouncesField(comment);
  });

  /**
   * index.js makes the polite status span the field's description too, and
   * NVDA read the summary twice after one key, though the comment field's
   * one validator writes it once.
   * Scenario: Tab onto the empty comment field and type "x", listening
   * through the 1000 ms pause and reader latency.
   * Expected: focus stays in the field, and the screen reader speaks the
   * summary once, cannot be empty complete.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-validation/src/index.js
   */
  test(
    "[VL-N02] Typing a character speaks each requirement's status after the pause, keeping focus",
    { tags: ["VL-STATUS-SPOKEN-TWICE"] },
    async () => {
      await expectTypingSpeaksStatus(comment);
    },
  );
});
