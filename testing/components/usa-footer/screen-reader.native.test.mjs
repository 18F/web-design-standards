import { describe, expect, test } from "vitest";
import { probe, startFixtureServer } from "#components/usa-footer/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  announcesLandmark,
  announcesListOf,
  readToFooterLink,
  spokenLinkRole,
  tabToControl,
} from "#components/usa-footer/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so the footer shows its desktop layout: the big footer's sections
// are headings, never buttons. Safari reaches links through the driver's
// Option+Tab. The sign-up form's checks are in
// screen-reader-signup.native.test.mjs, which starts after the footer.

const primaryLink = "<Primary link>";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-footer",
});

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * The reading reached the link `label`, named the `role` landmark, with
 * `name` when given, and called the link a link; with `items`, it also
 * announced a list of that many items.
 */
async function expectLandmarkEntry(reading, { role, name, label, items }) {
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the ${name ? `"${name}" ` : ""}${role} landmark and "${label}" as a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesLandmark(reading.phrases, role, name),
        `The screen reader must announce the ${role} landmark. ${steps}`,
      ).toBe(true);
      if (items)
        expect(
          announcesListOf(reading.phrases, items),
          `The screen reader must announce a list of ${items} items. ${steps}`,
        ).toBe(true);
      expect(spokenLinkRole(reading.steps.at(-1), label), steps).toEqual([
        "link",
      ]);
    },
  );
}

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary footer landmark and
 * navigation list without USWDS, so a failure on a story can be attributed
 * to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's footer to its first link.
   * Expected: the screen reader announces the contentinfo landmark and reads
   * "Probe top link" as a link.
   */
  test(
    "[FT-N00] A plain footer announces its landmark and its first link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLandmarkEntry(await readToFooterLink(reader, probe.topLink), {
        role: "contentinfo",
        label: probe.topLink,
      });
    },
  );

  /**
   * Scenario: Tab from the before-control to "Probe top link", then move the
   * screen reader cursor to the first link of the probe's navigation.
   * Expected: the screen reader names the "Reader probe" navigation
   * landmark, announces a list of four items and reads "Probe first link" as
   * a link.
   */
  test(
    "[FT-N00] A plain navigation list announces its landmark, a list of four items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabToControl(reader, 1, probe.topLink);
      await expectLandmarkEntry(
        await readToFooterLink(reader, probe.links[0]),
        {
          role: "navigation",
          name: probe.landmark,
          label: probe.links[0],
          items: probe.links.length,
        },
      );
    },
  );
});

describe("default variant", () => {
  test("[FT-N01] Reading into the footer announces its landmark and the Return to top link", async () => {
    await open("default");
    await expectLandmarkEntry(await readToFooterLink(reader, "Return to top"), {
      role: "contentinfo",
      label: "Return to top",
    });
  });

  test("[FT-N02] The first navigation link announces the footer navigation landmark and a list of four items", async () => {
    await open("default");
    await tabToControl(reader, 1, "Return to top");
    await expectLandmarkEntry(await readToFooterLink(reader, primaryLink), {
      role: "navigation",
      name: "Footer navigation",
      label: primaryLink,
      items: 4,
    });
  });
});
