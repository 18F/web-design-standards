import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { expectEachTabAnnouncesLink } from "#support/native/link-walk.mjs";
import { announcesListWithItems } from "#support/native/speech.mjs";
import { heading, labels } from "#components/usa-summary-box/summary-box.mjs";
import {
  announcesRegion,
  linkLabels,
  probeLabels,
  readToSummaryBoxLink,
  spokenHeadingLevels,
  spokenLinkRole,
} from "#components/usa-summary-box/speech.mjs";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-summary-box",
});

/**
 * Presses Tab from the before-control once per label in `links`, expecting
 * each press to focus the next link in a region, and checks each press's
 * speech names that link and calls it a link. DOM focus is asserted before
 * the speech of the same press. NVDA's Chromium viewport is 1280 by 800 and
 * VoiceOver's Safari window 1280 by 900, so every link fits on one line, and
 * Safari reaches links through the driver's Option+Tab.
 */
const expectEachTabAnnouncesRegionLink = (links) =>
  expectEachTabAnnouncesLink(reader, links, {
    selector: '[role="region"] a',
    pageLabels: linkLabels,
  });

/**
 * Reads from the before-control to the first link and expects the region
 * `name`, its level 3 heading, a list of four items and the link `label`
 * with its link role. The failure context names the last cursor action and
 * where the screen reader stopped; the messages keep every step.
 */
async function expectRegionEntry(name, label) {
  const reading = await readToSummaryBoxLink(reader, label);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" region, its level 3 heading, a list of four items and "${label}" as a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesRegion(reading.phrases, name),
        `The screen reader must name the "${name}" region. ${steps}`,
      ).toBe(true);
      expect(
        spokenHeadingLevels(reading.phrases, name),
        `The screen reader must announce "${name}" as a level 3 heading. ${steps}`,
      ).toEqual([3]);
      expect(
        announcesListWithItems(reading.phrases, 4),
        `The screen reader must announce a list of four items. ${steps}`,
      ).toBe(true);
      expect(
        spokenLinkRole(reading.steps.at(-1), label),
        `Spoken link role. ${steps}`,
      ).toEqual(["link"]);
    },
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary named region, heading, list
 * and links in sentences without USWDS, so a failure on the story can be
 * attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's region to its first link.
   * Expected: the screen reader names the "Reader probe" region, announces
   * its level 3 heading and a list of four items, and reads "Probe first
   * link" as a link.
   */
  test(
    "[SB-N00] A plain named region announces its name, heading, a list of four items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectRegionEntry("Reader probe", probeLabels[0]);
    },
  );

  /**
   * Scenario: Tab from the before-control through the probe's four links.
   * Expected: each press focuses the next link, and its speech names that
   * link and calls it a link.
   */
  test(
    "[SB-N00] Plain links in sentences announce their names and link role on Tab",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectEachTabAnnouncesRegionLink(probeLabels);
    },
  );
});

describe("default variant", () => {
  test("[SB-N01] The first link announces the region, its heading, a list of four items and its role", async () => {
    await open("default");
    await expectRegionEntry(heading, labels[0]);
  });

  test("[SB-N02] Tab announces each link's name and link role", async () => {
    await open("default");
    await expectEachTabAnnouncesRegionLink(labels);
  });
});
