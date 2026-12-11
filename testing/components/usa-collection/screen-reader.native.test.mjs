import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  awaitsInteraction,
  speechUntilName,
  spokenHeadingLevels,
  spokenImageRole,
  spokenLinkRole,
} from "#components/usa-collection/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the collection shows its desktop layout. Lists, headings and
// pictures are not focusable, so only the screen reader's own cursor reads
// them.

/**
 * Screen reader cursor steps from the before-control to the first title: the
 * list, a picture or the calendar's month and day, and the title, with one
 * step spare.
 */
const maximumSteps = 5;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-collection",
});

const openProbe = (query = "") =>
  reader.open(`${server.url}/native-prerequisite${query}`);

/**
 * Moves the screen reader cursor from the before-control until a step reads
 * the title or alt text `name`, or `maximumSteps` pass, entering a VoiceOver
 * list group once when it stops on one.
 */
const readToName = (name) =>
  readUntil(reader, (steps) => speechUntilName(steps, name), {
    limit: maximumSteps,
    awaits: awaitsInteraction,
  });

/**
 * Reads from the before-control to the title `title` and expects a list of
 * three items announced on the way. The failure context names the last
 * cursor action and where the screen reader stopped; the messages keep every
 * step.
 */
async function expectListBeforeTitle(title) {
  const reading = await readToName(title);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have entered a list of three items before "${title}"`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${title}". ${steps}`,
      ).toBe(true);
      expect(
        announcesListWithItems(reading.phrases, 3),
        `The screen reader must announce a list of three items. ${steps}`,
      ).toBe(true);
    },
  );
}

/**
 * Reads from the before-control to the title `title` and expects the step
 * that reads it to call it a level 3 heading and a link.
 */
async function expectTitleSpeech(title) {
  const reading = await readToName(title);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  const last = reading.steps.at(-1);
  await expectAfter(
    reader,
    last,
    `the screen reader to announce "${title}" as a level 3 heading and a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${title}". ${steps}`,
      ).toBe(true);
      expect(spokenHeadingLevels(last, title), steps).toEqual([3]);
      expect(spokenLinkRole(last, title), steps).toEqual(["link"]);
    },
  );
}

/**
 * Reads from the before-control to the picture with alt text `alt` and
 * expects the step that reads it to call it an image.
 */
async function expectPictureSpeech(alt) {
  const reading = await readToName(alt);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  const last = reading.steps.at(-1);
  await expectAfter(
    reader,
    last,
    `the screen reader to announce "${alt}" as an image`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${alt}". ${steps}`,
      ).toBe(true);
      expect(spokenImageRole(last, alt), steps).toEqual(["image"]);
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML list of three items,
 * each a picture, a level 3 heading link and a paragraph, without USWDS, so
 * a failure on a story can be attributed: if the unmarked probe also loses
 * its list role, the screen reader or browser drops the role for list-style
 * none, not USWDS.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe list to its first title.
   * Expected: a list of three items is announced before "Probe title 1".
   */
  test(
    "[CL-N00] A plain list of headed items announces a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectListBeforeTitle("Probe title 1");
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe list styled with list-style none, to its first title.
   * Expected: a list of three items is announced before "Probe title 1".
   */
  test(
    "[CL-N00-unmarked] A plain list with list-style none announces a list of three items",
    { tags: ["prerequisite", "CL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await openProbe("?unmarked=1");
      await expectListBeforeTitle("Probe title 1");
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * probe's first title, a link inside an h3.
   * Expected: the step that reads "Probe title 1" calls it a level 3 heading
   * and a link.
   */
  test(
    "[CL-N00] A plain heading link announces its level and link role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectTitleSpeech("Probe title 1");
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * probe's first picture.
   * Expected: the step that reads "Probe picture 1" calls it an image.
   */
  test(
    "[CL-N00] A plain picture announces its alt text and image role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectPictureSpeech("Probe picture 1");
    },
  );
});

describe("default variant", () => {
  test("[CL-N01] The first title is announced as a level 3 heading and a link", async () => {
    await open("default");
    await expectTitleSpeech("Gears of Government President’s Award winners");
  });

  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the collection to its first title.
   * Expected: a list of three items is announced before the first title,
   * although the items show no markers.
   */
  test(
    "[CL-N02] The collection is announced as a list of three items before the first title",
    { tags: ["CL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await open("default");
      await expectListBeforeTitle(
        "Gears of Government President’s Award winners",
      );
    },
  );
});

describe("fancy-date variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control past
   * the first calendar date into the collection's first title.
   * Expected: a list of three items is announced before the first title.
   */
  test(
    "[CL-N02] The collection is announced as a list of three items before the first title",
    { tags: ["CL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await open("fancy-date");
      await expectListBeforeTitle(
        "Gears of Government President’s Award winners",
      );
    },
  );
});

describe("media variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control past
   * the first picture into the collection's first title.
   * Expected: a list of three items is announced before the first title.
   */
  test(
    "[CL-N02] The collection is announced as a list of three items before the first title",
    { tags: ["CL-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await open("media");
      await expectListBeforeTitle(
        "Gears of Government President’s Award winners",
      );
    },
  );

  test("[CL-N03] The first picture is announced with its alt text and image role", async () => {
    await open("media");
    await expectPictureSpeech("Gears of Government Awards - President's Award");
  });
});

describe("only-headers variant", () => {
  test("[CL-N01] The first title is announced as a level 3 heading and a link", async () => {
    await open("only-headers");
    await expectTitleSpeech("The eight principles of mobile-friendliness");
  });
});
