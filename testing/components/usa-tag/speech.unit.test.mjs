import { describe, expect, test } from "vitest";
import { phrase } from "#support/native/speech.mjs";
import { tagSpeech } from "#components/usa-tag/speech.mjs";

/**
 * What the native tag check decides from a reading: the cursor reached the
 * after-control, and the tag's speech, joined, contains the tag text.
 */
const passes = (reading, text) =>
  reading.ended && phrase(text).test(reading.phrases.join(" "));

/**
 * Controls for the speech parser the native tag checks rely on.
 * Scenario: phrase logs of a screen reader cursor moving from the
 * before-control, with the tag text in, out of or after the tag's speech.
 * Expected: the tag's speech is only what is read before the after-control,
 * with the fixture's own text removed, and the native check passes only
 * when the cursor reaches the after-control after reading the tag text.
 */
describe("tag speech", { tags: ["control"] }, () => {
  test("[TG-N01] The tag speech check accepts the tag text and rejects the buttons around it", () => {
    const reading = tagSpeech([
      ["Before tags, button"],
      ["INFO"],
      ["After tags, button"],
    ]);
    expect(reading).toEqual({ ended: true, phrases: ["_ button", "info"] });
    expect(passes(reading, "Info")).toBe(true);
  });

  test("[TG-N01] A tag spoken with the after-control in one step passes the tag speech check", () => {
    const reading = tagSpeech([["Big", "After tags, button"]]);
    expect(reading).toEqual({ ended: true, phrases: ["big"] });
    expect(passes(reading, "Big")).toBe(true);
  });

  test("[TG-N01] Tag text read across two steps passes the tag speech check", () => {
    const reading = tagSpeech([
      ["Before tags, button"],
      ["Probe"],
      ["word"],
      ["After tags, button"],
    ]);
    expect(reading.phrases).toEqual(["_ button", "probe", "word"]);
    expect(passes(reading, "Probe word")).toBe(true);
  });

  test("[TG-N01] Speech of the two buttons with no tag text between them fails the tag speech check", () => {
    const reading = tagSpeech([
      ["Before tags, button"],
      ["After tags, button"],
    ]);
    expect(reading.ended).toBe(true);
    expect(passes(reading, "Info")).toBe(false);
  });

  test("[TG-N01] Tag text read only after the after-control fails the tag speech check", () => {
    const reading = tagSpeech([["After tags, button"], ["INFO"]]);
    expect(reading).toEqual({ ended: true, phrases: [] });
    expect(passes(reading, "Info")).toBe(false);
  });

  test("[TG-N01] Speech that never reaches the after-control fails the tag speech check", () => {
    const reading = tagSpeech([["INFO"], [""]]);
    expect(reading.ended).toBe(false);
    expect(passes(reading, "Info")).toBe(false);
  });
});
