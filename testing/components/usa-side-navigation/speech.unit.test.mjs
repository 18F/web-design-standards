import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  announcesLandmark,
  awaitsInteraction,
  speechUntilLink,
  spokenCurrentState,
  spokenLinkRole,
} from "#components/usa-side-navigation/speech.mjs";

/**
 * Negative controls for the landmark parser the native side navigation
 * checks rely on.
 * Scenario: phrase logs with and without the landmark name and the
 * navigation role.
 * Expected: only the name and the role spoken together pass, never a role
 * taken from the name or the fixture text.
 */
describe("navigation landmark", { tags: ["control"] }, () => {
  test("[SN-N01] Each NVDA and VoiceOver landmark announcement passes the landmark check", () => {
    expect(
      announcesLandmark(
        ["Side navigation,,, navigation landmark", "list with 3 items"],
        "Side navigation",
      ),
    ).toBe(true);
    expect(
      announcesLandmark(["navigation, Side navigation"], "Side navigation"),
    ).toBe(true);
  });

  test("[SN-N01] A landmark name without the navigation role fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Side navigation", "list 3 items", "Parent link, link"],
        "Side navigation",
      ),
    ).toBe(false);
  });

  test("[SN-N01] A navigation role from fixture text or another landmark fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Side navigation test, heading level 1", "Before side navigations"],
        "Side navigation",
      ),
    ).toBe(false);
    expect(
      announcesLandmark(
        ["Reader probe navigation landmark"],
        "Side navigation",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak a link label with and without the link
 * role, or with a current state.
 * Expected: a role or state passes only when spoken apart from the link's
 * label and no other link on the side navigation pages is named.
 */
describe("link role and current state", { tags: ["control"] }, () => {
  test("[SN-N03] A current link announced by NVDA or VoiceOver passes the current state check", () => {
    expect(
      spokenCurrentState(
        ["list with 3 items", "Grandchild link link current page"],
        "Grandchild link",
      ),
    ).toEqual(["current"]);
    expect(
      spokenCurrentState(
        ["current page, link, Grandchild link"],
        "Grandchild link",
      ),
    ).toEqual(["current"]);
  });

  test("[SN-N03] The word current in a label fails the current state check", () => {
    expect(
      spokenCurrentState(["Probe current link, link"], "Probe current link"),
    ).toEqual([]);
  });

  test("[SN-N03] A current state spoken with another link's name fails the current state check", () => {
    expect(
      spokenCurrentState(
        ["Child link, link", "Grandchild link, current page"],
        "Child link",
      ),
    ).toEqual([]);
  });

  test("[SN-N01] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["Parent link"], "Parent link")).toEqual([]);
    expect(spokenLinkRole(["Parent link, link"], "Parent link")).toEqual([
      "link",
    ]);
  });
});

/**
 * Scenario: cursor steps that reach a link, pass a longer label containing
 * it, or never reach it, read with the side navigation pages' labels.
 * Expected: the speech ends at the first step that reads the link itself,
 * so a list announced later is never attributed to it.
 */
describe("link attribution", { tags: ["control"] }, () => {
  test("[SN-N02] A grandchild link fails the child link attribution check", () => {
    expect(
      speechUntilLink(
        [["list with 3 items", "link", "Grandchild link"]],
        "Child link",
      ),
    ).toMatchObject({ reached: false });
  });

  test("[SN-N02] A list announced after the link fails the list announcement check", () => {
    const reading = speechUntilLink(
      [["Child link, link"], ["list 3 items", "Grandchild link, link"]],
      "Child link",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 3)).toBe(false);
  });

  test("[SN-N02] A list announced up to the link passes the list announcement check", () => {
    const reading = speechUntilLink(
      [["list 3 items"], ["Grandchild link, link"], ["Grandchild link, link"]],
      "Grandchild link",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual(["list 3 items", "Grandchild link, link"]);
    expect(announcesListWithItems(reading.phrases, 3)).toBe(true);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver landmark or list group, a
 * link, the fixture heading or empty speech.
 * Expected: only a landmark or list reached before its link needs
 * interaction, never one read from a label or from the fixture text.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[SN-N01] A VoiceOver landmark or list group read without a link passes the group interaction check", () => {
    expect(awaitsInteraction([["Side navigation, navigation"]])).toBe(true);
    expect(awaitsInteraction([["list 3 items"]])).toBe(true);
  });

  test("[SN-N01] A read link, fixture text or empty speech fails the group interaction check", () => {
    expect(awaitsInteraction([["navigation", "Parent link, link"]])).toBe(
      false,
    );
    expect(awaitsInteraction([["Side navigation test, heading level 1"]])).toBe(
      false,
    );
    expect(awaitsInteraction([[]])).toBe(false);
  });
});
