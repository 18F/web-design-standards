import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-breadcrumb/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { speaksName } from "#support/native/speech.mjs";
import { trails } from "#components/usa-breadcrumb/breadcrumb.mjs";
import {
  announcesLandmark,
  announcesListOfFour,
  awaitsInteraction,
  speechUntilLabel,
  spokenCurrentState,
  spokenLinkRole,
} from "#components/usa-breadcrumb/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the breadcrumb shows its whole trail.

/**
 * Screen reader cursor steps from the before-control to the first link: a
 * landmark, a list and the link, with one step spare; on the plain HTML probe
 * the first item's number comes before the link, as below. The step that
 * enters a VoiceOver group is not counted.
 */
const linkSteps = 4;

/**
 * Screen reader cursor steps from the before-control to the current page on
 * the plain HTML probe: a landmark, then each item's number and its link or
 * the current page, with one step spare. VoiceOver stops on each number of
 * the probe's ordered list, which no stylesheet resets, as its own item; the
 * breadcrumb's list has no markers, so its trail takes five steps. The step
 * that enters a VoiceOver group is not counted.
 */
const currentPageSteps = 10;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-breadcrumb",
});

/**
 * Moves the screen reader cursor from the before-control until a step reads
 * the link or current page `label`, or `limit` steps pass, entering a
 * VoiceOver landmark or list group once when it stops on one. NVDA reads the
 * trail as lines that can hold several crumbs, so `line` is the step that
 * reads `label`, joined to the next step when NVDA's line ends inside it.
 */
const readToLabel = (label, limit) =>
  readUntil(reader, (steps) => speechUntilLabel(steps, label), {
    limit,
    awaits: awaitsInteraction,
  });

/**
 * Reads from the before-control to the first link and expects the landmark
 * `name`, a list of four items and the link `label` with its link role. The
 * failure context names the last cursor action and where the screen reader
 * stopped; the messages keep every step.
 */
async function expectLandmarkEntry(name, label) {
  const reading = await readToLabel(label, linkSteps);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" navigation landmark, a list of four items and "${label}" as a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesLandmark(reading.phrases, name),
        `The screen reader must name the "${name}" navigation landmark. ${steps}`,
      ).toBe(true);
      expect(
        announcesListOfFour(reading.phrases),
        `The screen reader must announce a list of four items. ${steps}`,
      ).toBe(true);
      expect(spokenLinkRole(reading.line, label), steps).toEqual(["link"]);
    },
  );
}

/**
 * Reads from the before-control to the current page `current` and expects
 * it named in whole with its current state.
 */
async function expectCurrentPageSpeech(current) {
  const reading = await readToLabel(current, currentPageSteps);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce "${current}" as the current page`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${current}". ${steps}`,
      ).toBe(true);
      expect(
        speaksName(reading.line, current),
        `speech names "${current}" as whole words. ${steps}`,
      ).toBe(true);
      expect(spokenCurrentState(reading.line, current), steps).toEqual([
        "current",
      ]);
    },
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML breadcrumb trail and an
 * item with aria-current="page" without USWDS, so a failure on an example
 * can be attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's navigation landmark to its first link.
   * Expected: the screen reader names the "Reader probe" navigation
   * landmark, announces a list of four items and reads "Probe first link" as
   * a link.
   */
  test(
    "[BC-N00] A plain trail announces its landmark, a list of four items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLandmarkEntry("Reader probe", "Probe first link");
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the probe's links to its last item, "Probe destination", which has
   * aria-current="page".
   * Expected: the screen reader names "Probe destination" and speaks its
   * current state.
   */
  test(
    "[BC-N00] A plain item with aria-current announces its name and current state",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectCurrentPageSpeech("Probe destination");
    },
  );
});

describe("default variant", () => {
  test("[BC-N01] Home announces the navigation landmark, a list of four items and its link role", async () => {
    await open("default");
    await expectLandmarkEntry("Breadcrumbs", "Home");
  });

  test("[BC-N02] The current page announces its name and current state", async () => {
    await open("default");
    await expectCurrentPageSpeech(trails.default.current);
  });
});

describe("truncate variant", () => {
  test("[BC-N01] Home announces the navigation landmark, a list of four items and its link role", async () => {
    await open("truncate");
    await expectLandmarkEntry("Breadcrumbs", "Home");
  });

  test("[BC-N02] The current page announces its name and current state", async () => {
    await open("truncate");
    await expectCurrentPageSpeech(trails.truncate.current);
  });
});

describe("metadata integration", () => {
  test("[BC-N01] Home announces the navigation landmark, a list of four items and its link role", async () => {
    await open("metadata");
    await expectLandmarkEntry("Breadcrumbs", "Home");
  });

  test("[BC-N02] The current page announces its name and current state", async () => {
    await open("metadata");
    await expectCurrentPageSpeech(trails.metadata.current);
  });
});
