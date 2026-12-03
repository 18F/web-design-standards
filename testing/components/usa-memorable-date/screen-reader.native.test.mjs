import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize } from "#support/native/speech.mjs";
import { before, fields } from "#components/usa-memorable-date/date.mjs";
import {
  expectFieldSpeech,
  expectLegendBeforeMonth,
  monthFieldSpeech,
} from "#components/usa-memorable-date/speech.mjs";

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: before,
});

/** Where focus is and what the field holds. */
const fieldState = (id) => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.id ?? null,
  value: document.getElementById(id).value,
});

/**
 * Tabs from the sentinel through the three fields. After each Tab, focus is on
 * the next field, which stays empty, and the speech names that field with its
 * role and own hint.
 */
async function expectTabsAnnounceFields(options = {}) {
  for (const field of fields) {
    const speech = await reader.press("Tab");
    await expectAfter(
      reader,
      speech,
      `focus on the empty field "${field.label}" and the reader to announce its label, role and hint`,
      async () => {
        expect(
          await reader.evaluate(fieldState, field.id),
          `Focus must move to ${field.id} and leave it empty`,
        ).toEqual({ documentFocused: true, focused: field.id, value: "" });
        expectFieldSpeech(speech, field, options);
      },
    );
  }
}

/**
 * Reads from the sentinel with the reader cursor until the steps read so far
 * have spoken the Month label and then a select role, and returns every
 * phrase read on the way. VoiceOver reads a group as one item until the
 * cursor interacts with it.
 */
async function readToMonth() {
  await reader.beginBrowse();
  const steps = [];
  let enteredGroup = false;
  for (let step = 0; step < 8; step += 1) {
    steps.push(await reader.next());
    if (monthFieldSpeech(steps)) return steps.flat();
    const words = normalize(steps.at(-1).join(" "));
    if (!enteredGroup && /\bgroup(?:ing)?\b/.test(words)) {
      enteredGroup = true;
      steps.push(await reader.interact());
      if (monthFieldSpeech(steps)) return steps.flat();
    }
  }
  expect.fail(
    `Reader cursor did not reach the month field: ${JSON.stringify(steps.flat())}`,
  );
}

describe("default variant", () => {
  test("[MM-N01] Tab to each field announces its label, role and own hint", async () => {
    await open("default");
    await expectTabsAnnounceFields();
  });

  test("[MM-N02] Reading into the group announces its legend before the month field", async () => {
    await open("default");
    expectLegendBeforeMonth(await readToMonth());
  });
});

describe("aria-disabled variant", () => {
  test("[MM-N03] Tab to each aria-disabled field announces it as unavailable", async () => {
    await open("aria-disabled");
    await expectTabsAnnounceFields({ disabled: true });
  });
});
