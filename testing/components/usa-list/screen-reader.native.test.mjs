import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-list/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { segmentAwaitsInteraction } from "#support/native/speech.mjs";
import {
  announcesListOfThree,
  listSpeech,
} from "#components/usa-list/speech.mjs";

/**
 * Screen reader cursor steps from the before-control to the last unstyled
 * item: three headings and nine items, with room for a group to enter and a
 * blank step.
 */
const maximumSteps = 20;
/**
 * In CI, VoiceOver walked past both styled lists for longer than the native
 * project's 180 second test timeout before reaching the unstyled list.
 */
const pastEarlierListsTimeout = 300000;

const { reader, server } = useNativeReader(startFixtureServer, {
  sentinelId: "before-list",
});

/**
 * Moves the screen reader cursor from the before-control until it has read
 * the three items after `heading`, or passed the example. Lists are not
 * focusable, so only the screen reader's own cursor reaches them. Each step
 * keeps the speech from the one cursor action that produced it.
 */
async function readList(path, heading, item) {
  await reader.open(`${server.url}${path}`);
  await reader.beginBrowse();
  const steps = [];
  let interacted = false;
  for (let step = 0; step < maximumSteps; step += 1) {
    steps.push(await reader.next());
    let reading = listSpeech(steps, heading, item);
    if (!interacted && segmentAwaitsInteraction(reading)) {
      interacted = true;
      steps.push(await reader.interact());
      reading = listSpeech(steps, heading, item);
    }
    if (reading.ended || reading.visits >= 3) return { ...reading, steps };
  }
  return { ...listSpeech(steps, heading, item), steps };
}

/**
 * The failure context names the last cursor action and where the screen
 * reader stopped; the messages keep every step.
 */
async function expectListOfThree(reading) {
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    "the screen reader cursor to have read a list of three items",
    () => {
      expect(
        reading.entered,
        `The screen reader must read the heading. ${steps}`,
      ).toBe(true);
      expect(reading.visits, `Items read. ${steps}`).toBeGreaterThanOrEqual(3);
      expect(
        announcesListOfThree(reading.phrases),
        `The screen reader must announce a list of three items. ${steps}`,
      ).toBe(true);
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this runner's
 * screen reader announces an ordinary HTML list without USWDS styles, so a
 * failure on the unstyled list can be attributed: if the unmarked probe also
 * loses its list role, the screen reader or browser drops the role for
 * list-style none, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the plain HTML probe list.
   * Expected: it is announced as a list of three items while the screen
   * reader reads its three items.
   */
  test(
    "[LS-N00] A plain bulleted list is announced as a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await expectListOfThree(
        await readList("/native-prerequisite", "reader probe", "probe item"),
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the plain HTML probe list styled with list-style none.
   * Expected: it is announced as a list of three items while the screen
   * reader reads its three items.
   */
  test(
    "[LS-N00-unmarked] A plain list with list-style none is announced as a list of three items",
    { tags: ["prerequisite", "LS-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await expectListOfThree(
        await readList(
          "/native-prerequisite?unmarked=1",
          "reader probe",
          "probe item",
        ),
      );
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the unordered example.
   * Expected: it is announced as a list of three items while the screen
   * reader reads its three items.
   */
  test("[LS-N01] The unordered list is announced as a list of three items", async () => {
    await expectListOfThree(
      await readList("/", "unordered list", "unordered list item"),
    );
  });

  /**
   * Scenario: the screen reader cursor moves past the unordered example to
   * the ordered example.
   * Expected: it is announced as a list of three items.
   */
  test(
    "[LS-N01] The ordered list is announced as a list of three items",
    { timeout: pastEarlierListsTimeout },
    async () => {
      await expectListOfThree(
        await readList("/", "ordered list", "ordered list item"),
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves past both styled lists to the
   * unstyled example, whose items have no bullets.
   * Expected: it is still announced as a list of three items.
   */
  test(
    "[LS-N02] The unstyled list is announced as a list of three items",
    { timeout: pastEarlierListsTimeout, tags: ["LS-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await expectListOfThree(
        await readList("/", "unstyled list", "unstyled list item"),
      );
    },
  );
});
