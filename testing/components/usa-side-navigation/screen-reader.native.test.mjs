import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { announcesListWithItems, speaksName } from "#support/native/speech.mjs";
import {
  announcesLandmark,
  currentPageLabel,
  readToSidenavLink,
  spokenCurrentState,
  spokenLinkRole,
  tabToSidenavLink,
} from "#components/usa-side-navigation/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the side navigation shows its desktop layout. Safari reaches
// links through the driver's Option+Tab.

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-side-navigation",
});

/**
 * Opens a story with its "Current page" link renamed, since that label is
 * also the state the screen reader speaks for a current link.
 */
async function openStory(variant) {
  await open(variant);
  await reader.evaluate((label) => {
    for (const link of document.querySelectorAll(".usa-sidenav a"))
      if (link.textContent.trim() === "Current page") link.textContent = label;
  }, currentPageLabel);
}

/**
 * The failure context names the last cursor action and where the screen
 * reader stopped; the messages keep every step.
 */
async function expectListEntry(reading, label) {
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to have entered a list of three items at "${label}"`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesListWithItems(reading.phrases, 3),
        `The screen reader must announce a list of three items. ${steps}`,
      ).toBe(true);
    },
  );
}

/**
 * Reads from the before-control to the first link and expects the landmark
 * `name`, a list of three items and the link `label` with its link role.
 */
async function expectLandmarkEntry(name, label) {
  const reading = await readToSidenavLink(reader, label);
  await expectListEntry(reading, label);
  const steps = JSON.stringify(reading.steps);
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" navigation landmark and "${label}" as a link`,
    () => {
      expect(
        announcesLandmark(reading.phrases, name),
        `The screen reader must name the "${name}" navigation landmark. Steps: ${steps}`,
      ).toBe(true);
      expect(spokenLinkRole(reading.steps.at(-1), label), steps).toEqual([
        "link",
      ]);
    },
  );
}

// One Tab's speech names the link and calls it a link and current.
async function expectCurrentLinkSpeech(speech, label) {
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${label}" as the current link`,
    () => {
      expect(
        speaksName(speech, label),
        `speech names "${label}" as whole words`,
      ).toBe(true);
      expect(spokenLinkRole(speech, label)).toEqual(["link"]);
      expect(spokenCurrentState(speech, label)).toEqual(["current"]);
    },
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML navigation list, nested
 * list and aria-current link without USWDS, so a failure on a story can be
 * attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's navigation landmark to its first link.
   * Expected: the screen reader names the "Reader probe" navigation
   * landmark, announces a list of three items and reads "Probe first link"
   * as a link.
   */
  test(
    "[SN-N00] A plain navigation list announces its landmark, a list of three items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLandmarkEntry("Reader probe", "Probe first link");
    },
  );

  /**
   * Scenario: Tab from the before-control to "Probe current link", then move
   * the screen reader cursor to the first link of its nested list.
   * Expected: the screen reader announces a list of three items and reads
   * "Probe child link".
   */
  test(
    "[SN-N00] A plain nested list announces a list of three items",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabToSidenavLink(reader, 1, "Probe current link");
      await expectListEntry(
        await readToSidenavLink(reader, "Probe child link"),
        "Probe child link",
      );
    },
  );

  /**
   * Scenario: Tab from the before-control to "Probe current link", which has
   * aria-current="page", capturing the speech.
   * Expected: the screen reader names "Probe current link", calls it a link
   * and speaks its current state.
   */
  test(
    "[SN-N00] A plain link with aria-current announces its name, link role and current state",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectCurrentLinkSpeech(
        await tabToSidenavLink(reader, 1, "Probe current link"),
        "Probe current link",
      );
    },
  );
});

describe("default variant", () => {
  test("[SN-N01] The first link announces the navigation landmark, a list of three items and its role", async () => {
    await openStory("default");
    await expectLandmarkEntry("Side navigation", currentPageLabel);
  });

  /**
   * Scenario: Tab from the before-control to the first link, which the story
   * styles as the current page, capturing the speech. Its "Current page"
   * label is renamed "Section overview" so the label never supplies the
   * state.
   * Expected: the screen reader names "Section overview", calls it a link
   * and speaks its current state.
   */
  test(
    "[SN-N03] The current link announces its name, link role and current state",
    { tags: ["SN-CURRENT-STATE-MISSING"] },
    async () => {
      await openStory("default");
      await expectCurrentLinkSpeech(
        await tabToSidenavLink(reader, 0, currentPageLabel),
        currentPageLabel,
      );
    },
  );
});

describe("two-levels variant", () => {
  test("[SN-N02] The first child link announces a list of three items", async () => {
    await openStory("two-levels");
    await tabToSidenavLink(reader, 1, currentPageLabel);
    await expectListEntry(
      await readToSidenavLink(reader, "Child link"),
      "Child link",
    );
  });
});

describe("three-levels variant", () => {
  test("[SN-N02] The first grandchild link announces a list of three items", async () => {
    await openStory("three-levels");
    await tabToSidenavLink(reader, 3, "Child link");
    await expectListEntry(
      await readToSidenavLink(reader, "Grandchild link"),
      "Grandchild link",
    );
  });

  /**
   * Scenario: Tab from the before-control to the second grandchild link,
   * which the story styles as the current page, capturing the speech.
   * Expected: the screen reader names "Grandchild link", calls it a link and
   * speaks its current state.
   */
  test(
    "[SN-N03] The current grandchild link announces its name, link role and current state",
    { tags: ["SN-CURRENT-STATE-MISSING"] },
    async () => {
      await openStory("three-levels");
      await expectCurrentLinkSpeech(
        await tabToSidenavLink(reader, 5, "Grandchild link"),
        "Grandchild link",
      );
    },
  );
});
