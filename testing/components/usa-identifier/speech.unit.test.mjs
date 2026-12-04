import { describe, expect, test } from "vitest";
import { announcesNavigationLandmark } from "#support/native/speech.mjs";
import {
  announcesListOfSeven,
  announcesRegion,
  awaitsInteraction,
  readToIdentifierLink,
  speechUntilLink,
  spokenLinkRole,
} from "#components/usa-identifier/speech.mjs";

/**
 * Negative and positive controls for the region parser the native masthead
 * checks rely on.
 * Scenario: phrase logs with and without the region name and the region
 * role.
 * Expected: only the name and the role spoken together pass.
 */
describe("masthead region", { tags: ["control"] }, () => {
  test("[ID-N01] Each NVDA and VoiceOver region announcement passes the region check", () => {
    expect(
      announcesRegion(
        ["Agency identifier, region", "link, graphic, <Parent agency> logo"],
        "Agency identifier,",
      ),
    ).toBe(true);
    expect(
      announcesRegion(
        ["region, Identificador de la agencia,,,"],
        "Identificador de la agencia,,,",
      ),
    ).toBe(true);
  });

  test("[ID-N01] A region name without the region role fails the region check", () => {
    expect(
      announcesRegion(
        ["Agency identifier", "link, <Parent agency> logo"],
        "Agency identifier,",
      ),
    ).toBe(false);
  });

  test("[ID-N01] Another region's announcement fails the region check", () => {
    expect(
      announcesRegion(
        ["Agency description, region", "domain.gov"],
        "Agency identifier,",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak a logo or required link's label with and
 * without the link role.
 * Expected: the role passes only when spoken apart from the label and no
 * other link is named, so "Probe link one" never supplies it.
 */
describe("link role", { tags: ["control"] }, () => {
  test("[ID-N01] A logo link announced by NVDA or VoiceOver passes the link role check", () => {
    expect(
      spokenLinkRole(
        ["link, graphic, <Parent agency> logo"],
        "<Parent agency> logo",
      ),
    ).toEqual(["link"]);
    expect(
      spokenLinkRole(
        ["Parent agency logo, image, link"],
        "<Parent agency> logo",
      ),
    ).toEqual(["link"]);
  });

  test("[ID-N01] A logo spoken with the disclaimer link's role fails the link role check", () => {
    expect(
      spokenLinkRole(
        ["graphic, <Parent agency> logo", "<Parent agency>, link"],
        "<Parent agency> logo",
      ),
    ).toEqual([]);
  });

  test("[ID-N02] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["Probe link one"], "Probe link one")).toEqual([]);
    expect(spokenLinkRole(["Probe link one, link"], "Probe link one")).toEqual([
      "link",
    ]);
  });
});

/**
 * Scenario: phrase logs that speak the "Important links" landmark and a
 * list with seven, three or no items.
 * Expected: only a navigation role and a list of seven items pass, never a
 * count or role taken from a link label.
 */
describe("navigation list", { tags: ["control"] }, () => {
  test("[ID-N02] Each NVDA and VoiceOver landmark and list announcement passes the navigation list check", () => {
    const nvda = [
      "Important links,, navigation landmark",
      "list with 7 items",
      "link, About <Parent shortname>",
    ];
    const voiceOver = [
      "navigation, Enlaces importantes,,,,",
      "list 7 items",
      "Acerca de <Parent shortname>, link",
    ];
    expect(announcesNavigationLandmark(nvda, "Important links,,")).toBe(true);
    expect(announcesListOfSeven(nvda)).toBe(true);
    expect(
      announcesNavigationLandmark(voiceOver, "Enlaces importantes,,,,"),
    ).toBe(true);
    expect(announcesListOfSeven(voiceOver)).toBe(true);
  });

  test("[ID-N02] A list of another length fails the navigation list check", () => {
    expect(
      announcesListOfSeven([
        "Important links, navigation landmark",
        "list with 3 items",
      ]),
    ).toBe(false);
    expect(announcesListOfSeven(["Probe link seven, link"])).toBe(false);
  });

  test("[ID-N02] A landmark name without the navigation role fails the navigation list check", () => {
    expect(
      announcesNavigationLandmark(
        ["Important links", "list 7 items", "About <Parent shortname>, link"],
        "Important links,",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: cursor steps that reach a link, pass a longer label containing
 * it, or never reach it.
 * Expected: the speech ends at the first step that reads the link itself,
 * so a role announced later is never attributed to it.
 */
describe("link attribution", { tags: ["control"] }, () => {
  test("[ID-N01] A logo link fails the disclaimer link attribution check", () => {
    expect(
      speechUntilLink(
        [["Agency identifier, region", "link, <Parent agency> logo"]],
        "<Parent agency>",
      ),
    ).toMatchObject({ reached: false });
  });

  test("[ID-N02] A list announced after the link fails the navigation list check", () => {
    const reading = speechUntilLink(
      [
        ["About <Parent shortname>, link"],
        ["list 7 items", "Accessibility statement, link"],
      ],
      "About <Parent shortname>",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListOfSeven(reading.phrases)).toBe(false);
  });

  test("[ID-N02] A list announced up to the link passes the navigation list check", () => {
    const reading = speechUntilLink(
      [
        ["Important links, navigation"],
        ["list 7 items"],
        ["About <Parent shortname>, link"],
        ["Accessibility statement, link"],
      ],
      "About <Parent shortname>",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "Important links, navigation",
      "list 7 items",
      "About <Parent shortname>, link",
    ]);
    expect(announcesListOfSeven(reading.phrases)).toBe(true);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver region, landmark or list
 * group, the cursor leaving a region, a link, the fixture text or empty
 * speech.
 * Expected: only a group reached before its link needs interaction, never
 * a region the cursor is leaving.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[ID-N01] A VoiceOver region, landmark or list group read without a link passes the group interaction check", () => {
    expect(awaitsInteraction([["Agency identifier, region"]])).toBe(true);
    expect(awaitsInteraction([["Important links, navigation"]])).toBe(true);
    expect(awaitsInteraction([["list 7 items"]])).toBe(true);
    expect(
      awaitsInteraction([
        ["end of Agency identifier, region"],
        ["end of Agency identifier, region", "Important links, navigation"],
      ]),
    ).toBe(true);
  });

  test("[ID-N01] A read link, fixture text or empty speech fails the group interaction check", () => {
    expect(awaitsInteraction([["region", "link, <Parent agency> logo"]])).toBe(
      false,
    );
    expect(awaitsInteraction([["After identifier, button"]])).toBe(false);
    expect(awaitsInteraction([[]])).toBe(false);
  });

  test("[ID-N02] A VoiceOver stop leaving a region fails the group interaction check", () => {
    expect(awaitsInteraction([["end of Agency description, region"]])).toBe(
      false,
    );
    expect(
      awaitsInteraction([["end of Descripción de la agencia,,,, region"]]),
    ).toBe(false);
    expect(awaitsInteraction([["end of Reader probe region"]])).toBe(false);
  });
});

/**
 * Scenario: a scripted reader replays VoiceOver's stops after the
 * disclaimer link, from CI: the cursor leaves the description region, then
 * the masthead region. Interacting would enter the description again at
 * its start.
 * Expected: the walk moves on past both stops and never interacts.
 */
describe("cursor walk", { tags: ["control"] }, () => {
  test("[ID-N02] Leaving the description and masthead regions without interaction passes the cursor walk check", async () => {
    const stops = [
      ["end of Agency description, region"],
      ["end of Agency identifier, region"],
    ];
    const actions = [];
    const reader = {
      beginBrowse: async () => {
        actions.push("beginBrowse");
      },
      next: async () => {
        actions.push("next");
        return stops.shift() ?? [];
      },
      interact: async () => {
        actions.push("interact");
        return ["domain.gov"];
      },
    };
    const reading = await readToIdentifierLink(
      reader,
      "About Parent shortname",
      2,
    );
    expect(reading.reached).toBe(false);
    expect(actions).toEqual(["beginBrowse", "next", "next"]);
    expect(reading.steps).toEqual([
      ["end of Agency description, region"],
      ["end of Agency identifier, region"],
    ]);
  });
});
