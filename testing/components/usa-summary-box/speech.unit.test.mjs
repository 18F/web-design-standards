import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  announcesRegion,
  awaitsInteraction,
  speechUntilLink,
  spokenHeadingLevels,
  spokenLinkRole,
} from "#components/usa-summary-box/speech.mjs";

/**
 * Negative controls for the region and heading parsers the native summary
 * box checks rely on.
 * Scenario: phrase logs with and without the region role, the heading level
 * and the name.
 * Expected: only the name spoken with the role or level passes, never a
 * role or level taken from another region, heading or the fixture text.
 */
describe("region and heading", { tags: ["control"] }, () => {
  test("[SB-N01] Each NVDA and VoiceOver region announcement passes the region check", () => {
    expect(
      announcesRegion(
        ["Key information region", "Key information, heading level 3"],
        "Key information",
      ),
    ).toBe(true);
    expect(
      announcesRegion(["Key information, region"], "Key information"),
    ).toBe(true);
  });

  test("[SB-N01] A region name without the region role fails the region check", () => {
    expect(
      announcesRegion(
        ["Key information, heading level 3", "list 4 items"],
        "Key information",
      ),
    ).toBe(false);
  });

  test("[SB-N01] A region role spoken with another name fails the region check", () => {
    expect(announcesRegion(["Reader probe region"], "Key information")).toBe(
      false,
    );
    expect(
      announcesRegion(
        ["Reader probe region", "Key information, heading level 3"],
        "Key information",
      ),
    ).toBe(false);
  });

  test("[SB-N01] Each NVDA and VoiceOver heading announcement passes the heading check", () => {
    expect(
      spokenHeadingLevels(
        ["Key information region", "Key information, heading level 3"],
        "Key information",
      ),
    ).toEqual([3]);
    expect(
      spokenHeadingLevels(
        ["heading level 3, Key information"],
        "Key information",
      ),
    ).toEqual([3]);
  });

  test("[SB-N01] Another heading level or another heading fails the heading check", () => {
    expect(
      spokenHeadingLevels(
        ["Key information, heading level 2"],
        "Key information",
      ),
    ).toEqual([2]);
    expect(
      spokenHeadingLevels(
        ["Summary box test, heading level 3", "Key information"],
        "Key information",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that speak a link label with and without the link
 * role, or together with another link's label.
 * Expected: the role passes only when spoken apart from the link's label and
 * no other link is named.
 */
describe("link role", { tags: ["control"] }, () => {
  test("[SB-N02] A visited or unvisited link announced by NVDA or VoiceOver passes the link role check", () => {
    expect(
      spokenLinkRole(["visited link find shelter"], "find shelter"),
    ).toEqual(["link"]);
    expect(
      spokenLinkRole(
        ["your community’s warning system, link"],
        "your community’s warning system",
      ),
    ).toEqual(["link"]);
  });

  test("[SB-N02] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["Probe first link"], "Probe first link")).toEqual(
      [],
    );
  });

  test("[SB-N02] Speech that names two links fails the link role check", () => {
    expect(
      spokenLinkRole(["link frostbite and link hypothermia"], "frostbite"),
    ).toEqual([]);
  });
});

/**
 * Scenario: cursor steps that reach a link, announce a list after it, or
 * read only other links.
 * Expected: the speech ends at the first step that reads the link itself,
 * so a list announced later is never attributed to it.
 */
describe("link attribution", { tags: ["control"] }, () => {
  test("[SB-N01] A line that reads other links fails the link attribution check", () => {
    expect(
      speechUntilLink(
        [
          [
            "list with 4 items",
            "bullet Learn the signs of, and basic treatments for, link frostbite and link hypothermia.",
          ],
        ],
        "find shelter",
      ),
    ).toMatchObject({ reached: false });
  });

  test("[SB-N01] A list announced after the link fails the list announcement check", () => {
    const reading = speechUntilLink(
      [["Key information region"], ["find shelter, link"], ["list 4 items"]],
      "find shelter",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 4)).toBe(false);
  });

  test("[SB-N01] A list announced up to the link passes the list announcement check", () => {
    const reading = speechUntilLink(
      [
        ["Key information region", "Key information, heading level 3"],
        [
          "list with 4 items",
          "bullet If you are under a winter storm warning, visited link find shelter right away.",
        ],
        ["Sign up for, link, your community’s warning system"],
      ],
      "find shelter",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "Key information region",
      "Key information, heading level 3",
      "list with 4 items",
      "bullet If you are under a winter storm warning, visited link find shelter right away.",
    ]);
    expect(announcesListWithItems(reading.phrases, 4)).toBe(true);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver region or list group, a link,
 * the region's heading, the fixture heading or empty speech.
 * Expected: only a region or list reached before its link needs interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[SB-N01] A VoiceOver region or list group read without a link passes the group interaction check", () => {
    expect(awaitsInteraction([["Key information, region"]])).toBe(true);
    expect(awaitsInteraction([["list 4 items"]])).toBe(true);
  });

  test("[SB-N01] A read link, a heading or empty speech fails the group interaction check", () => {
    expect(
      awaitsInteraction([["list 4 items", "visited link find shelter"]]),
    ).toBe(false);
    expect(awaitsInteraction([["heading level 3, Key information"]])).toBe(
      false,
    );
    expect(awaitsInteraction([["Summary box test, heading level 1"]])).toBe(
      false,
    );
    expect(awaitsInteraction([[]])).toBe(false);
  });
});
