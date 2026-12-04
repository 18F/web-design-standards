import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  announcesRegion,
  awaitsInteraction,
  speechUntilText,
  spokenHeadingLevels,
  spokenLinkRole,
} from "#components/usa-site-alert/speech.mjs";

/**
 * Controls for the region parser the native site alert checks rely on.
 * Scenario: phrase logs with and without the region name and the region
 * role, with the name's commas read aloud, or with the region announced
 * after the message.
 * Expected: only the name and the role spoken together before the message,
 * with no comma read aloud, pass, never a name taken from the fixture text.
 */
describe("region", { tags: ["control"] }, () => {
  test("[SA-N01] Each NVDA and VoiceOver region announcement passes the region check", () => {
    expect(
      announcesRegion(
        ["Site alert,,, region", "heading level 3 Short alert message"],
        "Site alert",
      ),
    ).toBe(true);
    expect(announcesRegion(["Site alert, region"], "Site alert")).toBe(true);
  });

  test("[SA-N01] A region name without the region role fails the region check", () => {
    expect(
      announcesRegion(
        ["Site alert", "heading level 3, Short alert message"],
        "Site alert",
      ),
    ).toBe(false);
  });

  test("[SA-N01] A region name read with its commas fails the region check", () => {
    expect(
      announcesRegion(
        ["Site alert 6 comma region", "Short alert message."],
        "Site alert",
      ),
    ).toBe(false);
    expect(
      announcesRegion(
        ["Site alert comma comma, region", "Emergency alert message"],
        "Site alert",
      ),
    ).toBe(false);
  });

  test("[SA-N01] A region name from fixture text fails the region check", () => {
    expect(
      announcesRegion(
        ["Reader probe region", "Page content follows the site alert"],
        "Site alert",
      ),
    ).toBe(false);
  });

  test("[SA-N01] A region announced after the message fails the region check", () => {
    const reading = speechUntilText(
      [
        ["Short alert message. Additional context, link, a link"],
        ["Site alert region"],
      ],
      "Short alert message",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesRegion(reading.phrases, "Site alert")).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak a heading with and without its level, or
 * together with another heading.
 * Expected: a level passes only when spoken as "heading level" apart from
 * the heading's text and no other heading is named.
 */
describe("heading level", { tags: ["control"] }, () => {
  test("[SA-N02] Each NVDA and VoiceOver level 3 heading passes the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["Site alert region", "heading level 3 Short alert message"],
        "Short alert message",
      ),
    ).toEqual([3]);
    expect(
      spokenHeadingLevels(
        ["Short alert message, heading level 3"],
        "Short alert message",
      ),
    ).toEqual([3]);
  });

  test('[SA-N02] The heading level check accepts "heading level 3" and rejects the word heading in the text', () => {
    expect(
      spokenHeadingLevels(["Probe heading, level 3"], "Probe heading"),
    ).toEqual([]);
    expect(
      spokenHeadingLevels(["Probe heading, heading level 3"], "Probe heading"),
    ).toEqual([3]);
  });

  test("[SA-N02] A level spoken with another heading's name fails the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["Short alert message", "Site alert test, heading level 1"],
        "Short alert message",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that speak a link label with and without the link
 * role, or with another link's label.
 * Expected: the role passes only when spoken apart from the link's label and
 * no other link is named, so "a link" is never read inside "and another
 * link".
 */
describe("link role", { tags: ["control"] }, () => {
  test("[SA-N03] Each NVDA and VoiceOver link announcement passes the link role check", () => {
    expect(spokenLinkRole(["a link, link"], "a link")).toEqual(["link"]);
    expect(
      spokenLinkRole(["link, and another link"], "and another link"),
    ).toEqual(["link"]);
  });

  test("[SA-N03] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["a link"], "a link")).toEqual([]);
    expect(spokenLinkRole(["probe link"], "probe link")).toEqual([]);
  });

  test("[SA-N03] A link role spoken with another link's name fails the link role check", () => {
    expect(spokenLinkRole(["and another link, link"], "a link")).toEqual([]);
  });
});

/**
 * Scenario: cursor steps that reach the first list item, read past it, or
 * announce the list after it.
 * Expected: the speech ends at the first step that reads the item, so a list
 * announced later is never attributed to it.
 */
describe("text attribution", { tags: ["control"] }, () => {
  test("[SA-N04] A list announced after the first item fails the list announcement check", () => {
    const reading = speechUntilText(
      [
        ["Emergency alert message, heading level 3"],
        ["The primary emergency message and, link, a link"],
        ["list 3 items"],
      ],
      "The primary emergency message",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 3)).toBe(false);
  });

  test("[SA-N04] A list announced up to the first item passes the list announcement check", () => {
    const reading = speechUntilText(
      [
        ["list 3 items"],
        ["The primary emergency message and"],
        ["A final emergency message."],
      ],
      "The primary emergency message",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "list 3 items",
      "The primary emergency message and",
    ]);
    expect(announcesListWithItems(reading.phrases, 3)).toBe(true);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver region or list group, a
 * heading, the fixture heading or empty speech.
 * Expected: only a region or list reached before its text needs
 * interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[SA-N01] A VoiceOver region or list group read without text passes the group interaction check", () => {
    expect(awaitsInteraction([["Site alert, region"]])).toBe(true);
    expect(awaitsInteraction([["list 3 items"]])).toBe(true);
  });

  test("[SA-N01] A region step that reads the heading fails the group interaction check", () => {
    expect(
      awaitsInteraction([["region", "Short alert message, heading level 3"]]),
    ).toBe(false);
  });

  test("[SA-N01] The fixture heading naming the site alert fails the group interaction check", () => {
    expect(awaitsInteraction([["Site alert test, heading level 1"]])).toBe(
      false,
    );
  });

  test("[SA-N01] An empty step fails the group interaction check", () => {
    expect(awaitsInteraction([[]])).toBe(false);
  });
});
