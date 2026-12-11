import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-tag/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { phrase } from "#support/native/speech.mjs";
import { tagSpeech } from "#components/usa-tag/speech.mjs";

/**
 * Screen reader cursor steps from the before-control to the after-control:
 * one for the tag and one for the after-control, with room for a re-read of
 * the before-control and blank steps.
 */
const maximumSteps = 6;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-tag",
});

/**
 * Moves the screen reader cursor from the before-control until it reaches
 * the after-control. The tag is not focusable, so only the screen reader's
 * own cursor reaches it. Each step keeps the speech from the one cursor
 * action that produced it.
 */
async function readTag(load) {
  await load();
  await reader.beginBrowse();
  const steps = [];
  for (let step = 0; step < maximumSteps; step += 1) {
    steps.push(await reader.next());
    if (tagSpeech(steps).ended) break;
  }
  return { ...tagSpeech(steps), steps };
}

/**
 * The failure context names the last cursor action and where the screen
 * reader stopped; the messages keep every step.
 */
async function expectTextRead(reading, text) {
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have read "${text}" before the after-control`,
    () => {
      expect(
        reading.ended,
        `The screen reader must reach the after-control. ${steps}`,
      ).toBe(true);
      expect(
        reading.phrases.join(" "),
        `Speech before the after-control. ${steps}`,
      ).toMatch(phrase(text));
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader reads an ordinary span of text without USWDS
 * styles, so a failure on the tag can be attributed: if the plain span is
 * also skipped, the screen reader or browser is the cause, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the plain span to the after-control.
   * Expected: the span's text is read before the after-control.
   */
  test(
    "[TG-N00] Browse navigation announces plain inline text between the buttons",
    { tags: ["prerequisite"] },
    async () => {
      await expectTextRead(
        await readTag(() => reader.open(`${server.url}/native-prerequisite`)),
        "Probe word",
      );
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the tag to the after-control.
   * Expected: the tag's text is read before the after-control, in any letter
   * case.
   */
  test("[TG-N01] Browse navigation announces the tag text between its neighbors", async () => {
    await expectTextRead(await readTag(() => open("default")), "Info");
  });
});

describe("big variant", () => {
  test("[TG-N01] Browse navigation announces the tag text between its neighbors", async () => {
    await expectTextRead(await readTag(() => open("big")), "Big");
  });
});
