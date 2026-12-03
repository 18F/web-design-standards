import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-icon-list/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  announcesListWithItems,
  segmentAwaitsInteraction,
} from "#support/native/speech.mjs";
import {
  announcesImage,
  iconListSpeech,
} from "#components/usa-icon-list/speech.mjs";

/**
 * Screen reader cursor steps from the before-control past three items, with
 * room for a group to enter, the list's start and end and a blank step.
 */
const maximumSteps = 10;
/** The default story's items, as the page shows them. */
const defaultItems = [
  "Wash your hands for 20 seconds with soap",
  "Stay six feet away from others",
  "Avoid large gatherings",
];

const { reader, server } = useNativeReader(startFixtureServer, {
  sentinelId: "before-icon-list",
});

/**
 * Moves the screen reader cursor from the before-control until it has read
 * `count` steps with one of `items` or reached the after-control. Lists are
 * not focusable, so only the screen reader's own cursor reaches them. Each
 * step keeps the speech from the one cursor action that produced it.
 */
async function readIconList(path, items, count = items.length) {
  await reader.open(`${server.url}${path}`);
  await reader.beginBrowse();
  const steps = [];
  let interacted = false;
  for (let step = 0; step < maximumSteps; step += 1) {
    steps.push(await reader.next());
    let reading = iconListSpeech(steps, items);
    if (!interacted && segmentAwaitsInteraction(reading)) {
      interacted = true;
      steps.push(await reader.interact());
      reading = iconListSpeech(steps, items);
    }
    if (reading.ended || reading.visits >= count) return { ...reading, steps };
  }
  return { ...iconListSpeech(steps, items), steps };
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
      expect(reading.visits, `Items read. ${steps}`).toBeGreaterThanOrEqual(3);
      expect(
        announcesListWithItems(reading.phrases, 3),
        `The screen reader must announce a list of three items. ${steps}`,
      ).toBe(true);
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this runner's
 * screen reader announces an ordinary HTML list without USWDS styles, so a
 * failure on the icon list can be attributed: if the unmarked probe also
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
    "[IL-N00] A plain bulleted list is announced as a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await expectListOfThree(
        await readIconList("/native-prerequisite", ["probe item"], 3),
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
    "[IL-N00-unmarked] A plain list with list-style none is announced as a list of three items",
    { tags: ["prerequisite", "IL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await expectListOfThree(
        await readIconList(
          "/native-prerequisite?unmarked=1",
          ["probe item"],
          3,
        ),
      );
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the default icon list, whose items show icons instead of bullets.
   * Expected: it is announced as a list of three items while the screen
   * reader reads its three items.
   */
  test(
    "[IL-N01] The icon list is announced as a list of three items",
    { tags: ["IL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await expectListOfThree(await readIconList("/", defaultItems));
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * after-control through the default icon list.
   * Expected: the three items are read in order as their text, and no image
   * is announced for their hidden icons.
   */
  test("[IL-N02] Each item is read as its text in order with no image announced", async () => {
    const reading = await readIconList("/", defaultItems);
    const steps = `Steps: ${JSON.stringify(reading.steps)}`;
    await expectAfter(
      reader,
      reading.steps.at(-1),
      "the screen reader cursor to have read the three items",
      () => {
        expect(reading.read, `Items read in order. ${steps}`).toEqual(
          defaultItems,
        );
        expect(
          announcesImage(reading.phrases, defaultItems),
          `The screen reader must not announce an image. ${steps}`,
        ).toBe(false);
      },
    );
  });
});
