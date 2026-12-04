import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-process-list/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { segmentAwaitsInteraction } from "#support/native/speech.mjs";
import {
  announcesStepList,
  numbersBeforeTitles,
  processListSpeech,
} from "#components/usa-process-list/speech.mjs";

/**
 * Screen reader cursor moves from the before-control to the default story's
 * third title: each step's number, title and description, the first step's
 * nested list and its three items, and descriptions NVDA splits into several
 * lines, with room for a group to enter and blank moves.
 */
const maximumMoves = 30;
/**
 * In CI, VoiceOver took longer than the native project's 180 second test
 * timeout to walk about ten cursor moves of the list suite. The process list
 * needs more moves, and the default story speaks a long description on
 * several of them: in the first process list run, VoiceOver took 198 seconds
 * on a default story test. So every story test gets 300 seconds.
 */
const readingTimeout = 300000;

const titles = {
  default: [
    "Start a process",
    "Proceed to the second step",
    "Complete the step-by-step process",
  ],
  "custom-sizing": [
    "Start a process.",
    "Proceed to the second step.",
    "Complete the step-by-step process.",
  ],
  probe: ["Probe first step", "Probe second step", "Probe third step"],
};
titles["no-text"] = titles["custom-sizing"];

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, {
  sentinelId: "before-process-list",
});

/** Opens the plain HTML probe, with `query` such as `?counted=1`. */
const openProbe = (query = "") =>
  reader.open(`${server.url}/native-prerequisite${query}`);

/**
 * Runs `load` to open a page, then moves the screen reader cursor from the
 * before-control until it has read all three `stepTitles`, or passed the
 * example. Steps are not focusable, so only the screen reader's own cursor
 * reaches them. Each move keeps the speech from the one cursor action that
 * produced it.
 */
async function readProcessList(load, stepTitles) {
  await load();
  await reader.beginBrowse();
  const moves = [];
  let interacted = false;
  for (let move = 0; move < maximumMoves; move += 1) {
    moves.push(await reader.next());
    let reading = processListSpeech(moves, stepTitles);
    if (!interacted && segmentAwaitsInteraction(reading)) {
      interacted = true;
      moves.push(await reader.interact());
      reading = processListSpeech(moves, stepTitles);
    }
    if (reading.ended || reading.visits >= stepTitles.length)
      return { ...reading, moves };
  }
  return { ...processListSpeech(moves, stepTitles), moves };
}

/**
 * The failure context names the last cursor move and where the screen reader
 * stopped; the messages keep every move.
 */
async function expectStepList(reading, stepTitles) {
  const moves = `Moves: ${JSON.stringify(reading.moves)}`;
  await expectAfter(
    reader,
    reading.moves.at(-1),
    "the screen reader cursor to have read a list of three steps",
    () => {
      expect(
        reading.entered,
        `The screen reader must read past the before-control. ${moves}`,
      ).toBe(true);
      expect(reading.visits, `Step titles read. ${moves}`).toBe(3);
      expect(
        announcesStepList(reading.phrases, stepTitles[0]),
        `The screen reader must announce a list of three items before the first step. ${moves}`,
      ).toBe(true);
    },
  );
}

async function expectNumbersBeforeTitles(reading, stepTitles) {
  const moves = `Moves: ${JSON.stringify(reading.moves)}`;
  await expectAfter(
    reader,
    reading.moves.at(-1),
    "the screen reader cursor to have read each step's number before its title",
    () => {
      expect(reading.visits, `Step titles read. ${moves}`).toBe(3);
      expect(
        numbersBeforeTitles(reading.phrases, stepTitles),
        `Step numbers read before their titles. ${moves}`,
      ).toEqual([true, true, true]);
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary ordered list of steps without
 * USWDS styles, so a failure on a story can be attributed: if the counted
 * probe, numbered like the process list with `list-style: none` and a
 * `::before` counter, also loses its list role or its numbers, the screen
 * reader or browser drops them, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the plain ordered list.
   * Expected: it is announced as a list of three items before the first step.
   */
  test(
    "[PL-N00] A plain ordered list of steps is announced as a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await expectStepList(
        await readProcessList(() => openProbe(), titles.probe),
        titles.probe,
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the plain ordered list numbered by a `::before` counter with list-style
   * none.
   * Expected: it is announced as a list of three items, and each step's
   * number is read before its title.
   */
  test(
    "[PL-N00-counted] A plain list numbered by a counter is announced as a list with each number before its title",
    { tags: ["prerequisite"] },
    async () => {
      const reading = await readProcessList(
        () => openProbe("?counted=1"),
        titles.probe,
      );
      await expectStepList(reading, titles.probe);
      await expectNumbersBeforeTitles(reading, titles.probe);
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the default story.
   * Expected: it is announced as a list of three items before the first step,
   * and the screen reader reads all three step titles.
   */
  test(
    "[PL-N01] The steps are announced as a list of three items",
    { timeout: readingTimeout, tags: ["PL-LIST-ROLE-MISSING"] },
    async () => {
      await expectStepList(
        await readProcessList(() => openVariant("default"), titles.default),
        titles.default,
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the default story.
   * Expected: each step's number is read after the previous step and before
   * its own title.
   */
  test(
    "[PL-N02] Each step number is read before its title",
    { timeout: readingTimeout, tags: ["PL-STEP-NUMBER-MISSING"] },
    async () => {
      await expectNumbersBeforeTitles(
        await readProcessList(() => openVariant("default"), titles.default),
        titles.default,
      );
    },
  );
});

describe("custom-sizing variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the custom-sizing story.
   * Expected: it is announced as a list of three items before the first step,
   * and the screen reader reads all three step titles.
   */
  test(
    "[PL-N01] The steps are announced as a list of three items",
    { timeout: readingTimeout, tags: ["PL-LIST-ROLE-MISSING"] },
    async () => {
      await expectStepList(
        await readProcessList(
          () => openVariant("custom-sizing"),
          titles["custom-sizing"],
        ),
        titles["custom-sizing"],
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the custom-sizing story.
   * Expected: each step's number is read after the previous step and before
   * its own title.
   */
  test(
    "[PL-N02] Each step number is read before its title",
    { timeout: readingTimeout, tags: ["PL-STEP-NUMBER-MISSING"] },
    async () => {
      await expectNumbersBeforeTitles(
        await readProcessList(
          () => openVariant("custom-sizing"),
          titles["custom-sizing"],
        ),
        titles["custom-sizing"],
      );
    },
  );
});

describe("no-text variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the no-text story.
   * Expected: it is announced as a list of three items before the first step,
   * and the screen reader reads all three step titles.
   */
  test(
    "[PL-N01] The steps are announced as a list of three items",
    { timeout: readingTimeout, tags: ["PL-LIST-ROLE-MISSING"] },
    async () => {
      await expectStepList(
        await readProcessList(() => openVariant("no-text"), titles["no-text"]),
        titles["no-text"],
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the no-text story.
   * Expected: each step's number is read after the previous step and before
   * its own title.
   */
  test(
    "[PL-N02] Each step number is read before its title",
    { timeout: readingTimeout, tags: ["PL-STEP-NUMBER-MISSING"] },
    async () => {
      await expectNumbersBeforeTitles(
        await readProcessList(() => openVariant("no-text"), titles["no-text"]),
        titles["no-text"],
      );
    },
  );
});
