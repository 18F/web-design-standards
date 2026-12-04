import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { speaksName } from "#support/native/speech.mjs";
import { tabToLink } from "#support/native/link-walk.mjs";
import { spokenLinkWords } from "#components/usa-link/speech.mjs";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-link",
});

/** The links the walk counts: the example's, or the probe page's. */
const pageLinks = "#link-example a, .probe-link";

/**
 * Presses Tab from the before-control until focus reaches link `index` of
 * the page, labelled `label`, and returns the last press's speech.
 */
const tabToPageLink = (index, label) =>
  tabToLink(reader, index, label, { selector: pageLinks });

/**
 * One Tab's speech names the link `label` and speaks `words` besides it: the
 * words of any hidden external label, then the link role.
 */
async function expectLinkSpeech(speech, label, words) {
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${label}" as a link with ${JSON.stringify(words)}`,
    () => {
      expect(
        speaksName(speech, label),
        `Speech must name "${label}" as whole words`,
      ).toBe(true);
      expect(spokenLinkWords(speech, label), "Spoken link words").toEqual(
        words,
      );
    },
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML link whose name starts
 * with text that CSS generates and moves off screen, without USWDS, so a
 * failure on a story can be attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: Tab from the before-control to "probe link", whose ::before
   * generates "External." off screen, capturing the speech.
   * Expected: the screen reader names "probe link", speaks the generated
   * "External." and calls it a link.
   */
  test(
    "[LK-N00] A plain link with generated off-screen text announces that text, its name and link role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLinkSpeech(
        await tabToPageLink(0, "probe link"),
        "probe link",
        ["external", "link"],
      );
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: Tab from the before-control to the first link, capturing the
   * speech.
   * Expected: the screen reader names "a text link" and calls it a link,
   * with no external label.
   */
  test("[LK-N01] A text link announces its name and link role and no external label", async () => {
    await open("default");
    await expectLinkSpeech(
      await tabToPageLink(0, "a text link"),
      "a text link",
      ["link"],
    );
  });

  /**
   * Scenario: Tab from the before-control to the external link that opens in
   * the current tab, capturing the speech.
   * Expected: the screen reader speaks the hidden "External." label, names
   * "external website" and calls it a link, with no new tab words.
   */
  test("[LK-N02] An external link announces its hidden external label, name and link role", async () => {
    await open("default");
    await expectLinkSpeech(
      await tabToPageLink(2, "external website"),
      "external website",
      ["external", "link"],
    );
  });

  /**
   * Scenario: Tab from the before-control to the alternate external link on
   * the dark background, labelled "This", capturing the speech.
   * Expected: the screen reader speaks the hidden "External." label, names
   * "This" and calls it a link.
   */
  test("[LK-N02-dark] The alternate external link announces its hidden external label, name and link role", async () => {
    await open("default");
    await expectLinkSpeech(await tabToPageLink(5, "This"), "This", [
      "external",
      "link",
    ]);
  });

  /**
   * Scenario: Tab from the before-control to the external link with
   * target="_blank", capturing the speech.
   * Expected: the screen reader speaks the hidden "External, opens in a new
   * tab." label, names "external website" and calls it a link.
   */
  test("[LK-N03] A new-tab link announces that it opens in a new tab, its name and link role", async () => {
    await open("default");
    await expectLinkSpeech(
      await tabToPageLink(3, "external website"),
      "external website",
      ["opens in a new tab", "external", "link"],
    );
  });
});
