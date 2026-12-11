import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize, speaksEditRole } from "#support/native/speech.mjs";
import { spokenCounts } from "#components/usa-character-count/speech.mjs";
import {
  announcementPause,
  input,
  text,
  textarea,
} from "#components/usa-character-count/count.mjs";

const readerLatency = 1300;
const exceededListenWindow = announcementPause + readerLatency;

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-character-count",
});

const fieldState = (id) => {
  const field = document.getElementById(id);
  return {
    focused: document.hasFocus() && document.activeElement === field,
    length: field.value.length,
  };
};

/**
 * Tabs from the sentinel to `field` with native keys and returns the speech of
 * the Tab that reached it.
 */
async function tabToWithReader(field) {
  let speech = await reader.press("Tab");
  if (field === textarea) speech = await reader.press("Tab");
  await expectAfter(
    reader,
    speech,
    `focus on the empty field "${field.label}"`,
    async () =>
      expect(await reader.evaluate(fieldState, field.id)).toEqual({
        focused: true,
        length: 0,
      }),
  );
  return speech;
}

/**
 * Puts `length` characters in the focused field and lets USWDS handle the
 * input event as it would for typing. The reader's settle step before the next
 * key lets that update's own announcement finish, so the tested key's capture
 * holds only what that key caused.
 */
async function presetLength(field, length) {
  await reader.evaluate(
    ({ id, value }) => {
      const element = document.getElementById(id);
      element.value = value;
      element.dispatchEvent(new Event("input", { bubbles: true }));
    },
    { id: field.id, value: text(length) },
  );
}

/**
 * Tab into a field speaks its label, an edit role and the limit
 * instruction linked through aria-describedby.
 */
async function expectTabAnnouncesField(field) {
  await openVariant("default");
  const speech = await tabToWithReader(field);
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${field.label}", an edit role and the limit`,
    () => {
      const words = ` ${normalize(speech.join(" "))} `;
      expect(words).toContain(` ${normalize(field.label)} `);
      expect(speaksEditRole(speech), "Speech must have an edit role").toBe(
        true,
      );
      expect(words).toContain(
        ` you can enter up to ${field.limit} characters `,
      );
    },
  );
}

describe("default variant", () => {
  test("[CC-N01] Tab into the input announces its label, an edit role and the limit", async () => {
    await expectTabAnnouncesField(input);
  });

  test("[CC-N01] Tab into the textarea announces its label, an edit role and the limit", async () => {
    await expectTabAnnouncesField(textarea);
  });

  /**
   * Recovery below the limit is announced 100 ms after the key, well inside
   * the key's speech capture.
   */
  test("[CC-N02] Deleting back under the limit speaks the characters-left count while focus stays in the field", async () => {
    await openVariant("default");
    await tabToWithReader(input);
    await presetLength(input, input.limit + 1);
    const speech = await reader.press("Backspace");
    expect(await reader.evaluate(fieldState, input.id)).toEqual({
      focused: true,
      length: input.limit,
    });
    expect(spokenCounts(speech), `Speech: ${JSON.stringify(speech)}`).toEqual([
      { state: "left", count: 0 },
    ]);
  });

  /**
   * USWDS speaks the exceeded message after a 1200 ms pause in typing, longer
   * than the quiet second that ends an ordinary key capture, so the key is
   * sent inside one capture held open for the pause plus reader latency.
   */
  test("[CC-N03] Typing past the limit speaks the limit-exceeded count while focus stays in the field", async () => {
    await openVariant("default");
    await tabToWithReader(input);
    await presetLength(input, input.limit);
    const speech = await reader.pressAndListen("x", exceededListenWindow);
    expect(await reader.evaluate(fieldState, input.id)).toEqual({
      focused: true,
      length: input.limit + 1,
    });
    expect(spokenCounts(speech), `Speech: ${JSON.stringify(speech)}`).toEqual([
      { state: "over", count: 1 },
    ]);
  });
});
