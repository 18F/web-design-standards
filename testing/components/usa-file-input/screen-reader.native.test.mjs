import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-file-input/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { spokenFileInput } from "#components/usa-file-input/speech.mjs";
import { multiple, single } from "#components/usa-file-input/files.mjs";

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-file-input",
});

const inputState = (id) => {
  const input = document.getElementById(id);
  return {
    focused: document.hasFocus() && document.activeElement === input,
    files: input.files.length,
  };
};

/**
 * Failure context: the command's speech plus the speech its settle discarded.
 * After a silent settle, Guidepup can repeat the previous phrase there.
 */
const heard = (speech) =>
  JSON.stringify({ speech, settledBefore: reader.settledBefore(speech) });

/**
 * Tabs from the sentinel to the empty input `field` with native keys and
 * returns what that Tab's speech says about the input.
 */
async function tabToInputWithReader(field) {
  const speech = await reader.press("Tab");
  await expectAfter(
    reader,
    speech,
    `focus on the empty file input "${field.label}"`,
    async () =>
      expect(await reader.evaluate(inputState, field.id)).toEqual({
        focused: true,
        files: 0,
      }),
  );
  return { speech, spoken: spokenFileInput(speech, field) };
}

describe("multiple variant", () => {
  test("[FI-N01] Tab into the input announces a button role and its hint", async () => {
    await openVariant("multiple");
    const { speech, spoken } = await tabToInputWithReader(multiple);
    expect(spoken, heard(speech)).toMatchObject({ button: true, hint: true });
  });

  /**
   * Scenario: with a screen reader running, Tab from the sentinel to the
   * multiple file input.
   * Expected: the input is focused and the reader speaks its visible label,
   * "Input accepts multiple files".
   */
  test(
    "[FI-N02] Tab into the input announces its visible label",
    { tags: ["FI-LABEL-RELATION-MISSING"] },
    async () => {
      await openVariant("multiple");
      const { speech, spoken } = await tabToInputWithReader(multiple);
      expect(spoken.label, heard(speech)).toBe(true);
    },
  );
});

describe("aria-disabled variant", () => {
  test("[FI-N03] Tab into an aria-disabled input announces it as unavailable", async () => {
    await openVariant("aria-disabled");
    const { speech, spoken } = await tabToInputWithReader(single);
    expect(spoken, heard(speech)).toMatchObject({
      button: true,
      unavailable: true,
    });
  });
});
