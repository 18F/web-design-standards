import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { expectFieldSpeech } from "#components/usa-date-picker/speech.mjs";
import { start } from "#components/usa-date-range-picker/range.mjs";

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-date-range-picker",
});

const labels = { start: "Event start date", end: "Event end date" };

const readerFocus = () =>
  reader.evaluate(() => ({
    id: document.activeElement.id,
    documentFocused: document.hasFocus(),
  }));

/**
 * Presses `key` and expects DOM focus on the field for `side`, then its
 * label, edit role and format hint in that capture.
 */
async function expectFieldAnnounced(key, side) {
  const speech = await reader.press(key);
  await expectAfter(
    reader,
    speech,
    `focus on the ${side} date field`,
    async () =>
      expect(await readerFocus()).toEqual({
        id: `event-date-${side}`,
        documentFocused: true,
      }),
  );
  await expectAfter(
    reader,
    speech,
    `the reader to announce the ${side} date label, an edit role and the mm/dd/yyyy hint`,
    () =>
      expectFieldSpeech(speech, labels[side], {
        otherLabels: [labels[side === "start" ? "end" : "start"]],
      }),
  );
}

describe("default-date variant with a range of March 6 through 15, 1995", () => {
  test("[DR-N01] Tab into each field announces its own label, an edit role and the mm/dd/yyyy hint", async () => {
    await open("default-date");
    await expectFieldAnnounced("Tab", "start");
    const toggleSpeech = await reader.press("Tab");
    await expectAfter(
      reader,
      toggleSpeech,
      "focus on the start calendar toggle",
      async () =>
        expect(
          await reader.evaluate(
            (selector) => document.activeElement.matches(selector),
            start.toggle,
          ),
          "Focus must be on the start calendar toggle",
        ).toBe(true),
    );
    await expectFieldAnnounced("Tab", "end");
  });
});
