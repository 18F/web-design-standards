import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  expectEachTabAnnouncesLink,
  tabToLink,
} from "#support/native/link-walk.mjs";
import {
  announcesRegion,
  awaitsInteraction,
  linkLabels,
  speechUntilText,
  spokenHeadingLevels,
} from "#components/usa-site-alert/speech.mjs";

/**
 * Screen reader cursor steps from a start point to the first item of a list:
 * the region, the heading and the list, with one step spare. A VoiceOver
 * group the cursor enters takes a step of its own.
 */
const maximumSteps = 4;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-site-alert",
});

/** The page's links, which the Tab walks count from the before-control. */
const pageLinks = "a";

/**
 * Presses Tab from the before-control once per label in `labels`, expecting
 * each press to land on the next link of the page with that label and its
 * speech to name the link and call it a link, through
 * expectEachTabAnnouncesLink.
 */
const expectEachTabAnnouncesPageLink = (labels) =>
  expectEachTabAnnouncesLink(reader, labels, {
    selector: pageLinks,
    pageLabels: linkLabels,
  });

/**
 * Moves the screen reader cursor from where it is until a step reads `text`,
 * or `maximumSteps` pass, entering each VoiceOver group it stops on.
 */
const readToText = (text) =>
  readUntil(reader, (steps) => speechUntilText(steps, text), {
    limit: maximumSteps,
    awaits: awaitsInteraction,
    interactions: Infinity,
  });

/**
 * Reads from where the cursor is to `text`. The failure context names the
 * last cursor action and where the screen reader stopped; the messages keep
 * every step.
 */
async function readTo(text) {
  const reading = await readToText(text);
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have read "${text}"`,
    () =>
      expect(
        reading.reached,
        `The screen reader must read "${text}". Steps: ${JSON.stringify(reading.steps)}`,
      ).toBe(true),
  );
  return reading;
}

/**
 * The reading names the region `name` and speaks its region role, without
 * reading aloud the commas that end most of the stories' region names.
 */
async function expectRegion(reading, name) {
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" region`,
    () =>
      expect(
        announcesRegion(reading.phrases, name),
        `The screen reader must name the "${name}" region and its role without saying "comma". Steps: ${JSON.stringify(reading.steps)}`,
      ).toBe(true),
  );
}

/** The step that reads the heading `heading` speaks heading level 3. */
async function expectHeadingLevel3(reading, heading) {
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce "${heading}" as a level 3 heading`,
    () =>
      expect(
        spokenHeadingLevels(reading.steps.at(-1), heading),
        `Steps: ${JSON.stringify(reading.steps)}`,
      ).toEqual([3]),
  );
}

/**
 * Reads from where the cursor is to `item`, the first item of a list, and
 * expects a list of three items announced on the way.
 */
async function expectListEntry(item) {
  const reading = await readTo(item);
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have entered a list of three items at "${item}"`,
    () =>
      expect(
        announcesListWithItems(reading.phrases, 3),
        `The screen reader must announce a list of three items. Steps: ${JSON.stringify(reading.steps)}`,
      ).toBe(true),
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary named region, level 3
 * heading, link and list without USWDS, so a failure on a story can be
 * attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's region to its heading.
   * Expected: the screen reader names the "Reader probe" region with its
   * role and reads "Probe heading" as a level 3 heading.
   */
  test(
    "[SA-N00] A plain named region announces its name and role, then a level 3 heading",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      const reading = await readTo("Probe heading");
      await expectRegion(reading, "Reader probe");
      await expectHeadingLevel3(reading, "Probe heading");
    },
  );

  /**
   * Scenario: Tab from the before-control to "probe link", capturing the
   * speech.
   * Expected: the screen reader names "probe link" and calls it a link.
   */
  test(
    "[SA-N00] A plain link announces its name and link role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectEachTabAnnouncesPageLink(["probe link"]);
    },
  );

  /**
   * Scenario: Tab from the before-control to "probe link", then move the
   * screen reader cursor to the first item of the list after it.
   * Expected: the screen reader announces a list of three items and reads
   * "Probe first item".
   */
  test(
    "[SA-N00] A plain list announces a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabToLink(reader, 0, "probe link", { selector: pageLinks });
      await expectListEntry("Probe first item");
    },
  );
});

describe("default variant", () => {
  test("[SA-N01] Reading into the site alert announces the region name and role", async () => {
    await open("default");
    await expectRegion(await readTo("Short alert message"), "Site alert");
  });

  test("[SA-N02] The heading announces its text and level 3", async () => {
    await open("default");
    await expectHeadingLevel3(
      await readTo("Short alert message"),
      "Short alert message",
    );
  });

  test("[SA-N03] Tab to the link announces its name and link role", async () => {
    await open("default");
    await expectEachTabAnnouncesPageLink(["a link"]);
  });
});

describe("emergency variant", () => {
  test("[SA-N02] The heading announces its text and level 3", async () => {
    await open("emergency");
    await expectHeadingLevel3(
      await readTo("Emergency alert message"),
      "Emergency alert message",
    );
  });
});

describe("emergency-list variant", () => {
  /**
   * Scenario: Tab from the before-control to "a link", then to "and another
   * link", capturing each press's speech.
   * Expected: the screen reader names each link and calls it a link.
   */
  test("[SA-N03] Tab to each link announces its name and link role", async () => {
    await open("emergency-list");
    await expectEachTabAnnouncesPageLink(["a link", "and another link"]);
  });

  /**
   * Scenario: the screen reader cursor moves from the before-control
   * through the region and heading to the first item of the message list.
   * Expected: the screen reader announces a list of three items and reads
   * "The primary emergency message".
   */
  test("[SA-N04] The message list announces a list of three items", async () => {
    await open("emergency-list");
    await expectListEntry("The primary emergency message");
  });
});

describe("emergency-slim variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the slim site alert, which has no heading, to its message.
   * Expected: the screen reader names the "Site alert" region with its role
   * before it reads "Short alert message".
   */
  test("[SA-N01] Reading into the site alert announces the region name and role", async () => {
    await open("emergency-slim");
    await expectRegion(await readTo("Short alert message"), "Site alert");
  });
});
