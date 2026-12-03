import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-select/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { speaksName } from "#support/native/speech.mjs";
import { pressObservedKey } from "#support/native/trusted-keys.mjs";
import { expectSelectSpeech } from "#components/usa-select/speech.mjs";
import {
  label,
  selectId,
  singleOptions,
} from "#components/usa-select/select.mjs";

const sentinelId = "before-select";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId,
});

/** Runs in the page: real document focus and the select's chosen options. */
const readerSelectState = (id) => {
  const select = document.getElementById(id);
  return {
    focused: document.hasFocus() && document.activeElement === select,
    value: select.value,
    selected: [...select.selectedOptions].map((option) => option.index),
  };
};

// A reader may announce a select's new choice after a pause of its own, so
// the letter is held in one capture this long.
const typeAheadWindow = 3000;

/**
 * Passes one letter key through the reader and proves one trusted keydown
 * reached the select that was focused before the key. Typing a letter
 * chooses an option in place on every platform, unlike the arrow keys; see
 * "Native key map" in the README.
 */
async function typeObserved(key) {
  return pressObservedKey(reader, key, { listenFor: typeAheadWindow });
}

/**
 * Tabs from the sentinel to the select with native keys and returns the
 * speech of that Tab, after proving focus reached the select with
 * `selected` chosen.
 */
async function tabToSelectWithReader(selected) {
  const speech = await reader.press("Tab");
  await expectAfter(reader, speech, `focus on "${label}"`, async () =>
    expect(await reader.evaluate(readerSelectState, selectId)).toMatchObject({
      focused: true,
      selected,
    }),
  );
  return speech;
}

describe("plain HTML probe", () => {
  /**
   * VoiceOver changes a closed select's choice on a typed letter without
   * speaking it, on this plain select too (`SL-VOICEOVER-TYPEAHEAD-SILENT`).
   * Scenario: a native reader types "s" into an unstyled HTML select showing
   * First.
   * Expected: a trusted keydown targets the focused select, Second is chosen,
   * focus stays and the reader announces Second, so a silent choice on the
   * USWDS select can be told from the reader's own behavior.
   */
  test(
    "[SL-N00] A letter key reaches a plain select as a trusted key",
    { tags: ["prerequisite", "SL-VOICEOVER-TYPEAHEAD-SILENT"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite`);
      await reader.press("Tab");
      expect(await reader.evaluate(readerSelectState, "probe")).toEqual({
        focused: true,
        value: "first",
        selected: [0],
      });
      const speech = await typeObserved("s");
      expect(await reader.evaluate(readerSelectState, "probe")).toEqual({
        focused: true,
        value: "second",
        selected: [1],
      });
      await expectAfter(reader, speech, 'the reader to announce "Second"', () =>
        expect(
          speaksName(speech, "Second"),
          `Speech: ${JSON.stringify(speech)}`,
        ).toBe(true),
      );
    },
  );
});

describe("default variant", () => {
  test("[SL-N01] Tab announces the label, the select role and the chosen option", async () => {
    await open("default");
    const speech = await tabToSelectWithReader([0]);
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${label}", a select role and "${singleOptions[0]}"`,
      () => expectSelectSpeech(speech, { value: singleOptions[0] }),
    );
  });

  /**
   * VoiceOver changes a closed select's choice on a typed letter without
   * speaking it, on the plain probe too (`SL-VOICEOVER-TYPEAHEAD-SILENT`).
   * Scenario: open the default story, Tab to the select showing "- Select -",
   * pass the next key through the reader and type "o".
   * Expected: one trusted keydown reaches the select, Option A is chosen with
   * focus still on the select, and the screen reader announces "Option A".
   */
  test(
    "[SL-N02] Typing a letter announces the newly chosen option while focus stays on the select",
    { tags: ["SL-VOICEOVER-TYPEAHEAD-SILENT"] },
    async () => {
      await open("default");
      await tabToSelectWithReader([0]);
      const speech = await typeObserved("o");
      expect(await reader.evaluate(readerSelectState, selectId)).toEqual({
        focused: true,
        value: "value1",
        selected: [1],
      });
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${singleOptions[1]}"`,
        () =>
          expect(
            speaksName(speech, singleOptions[1]),
            `Speech: ${JSON.stringify(speech)}`,
          ).toBe(true),
      );
    },
  );
});

describe("multiple variant", () => {
  test("[SL-N03] Tab announces the label and a list role", async () => {
    await open("multiple");
    const speech = await tabToSelectWithReader([]);
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${label}" and a list role`,
      () => expectSelectSpeech(speech, { multiple: true }),
    );
  });
});

describe("aria-disabled variant", () => {
  test("[SL-N04] Tab announces the aria-disabled select as unavailable", async () => {
    await open("aria-disabled");
    const speech = await tabToSelectWithReader([0]);
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${label}" as an unavailable select`,
      () =>
        expectSelectSpeech(speech, { value: singleOptions[0], disabled: true }),
    );
  });
});
