import { describe, expect, test } from "vitest";
import { speaksName } from "#support/native/speech.mjs";
import {
  announcesLandmark,
  announcesListOfFour,
  awaitsInteraction,
  speechUntilLabel,
  spokenCurrentState,
  spokenLinkRole,
} from "#components/usa-breadcrumb/speech.mjs";

const current =
  "Economically disadvantaged women-owned small business federal contracting program";
const metadataCurrent =
  "Women-owned small business federal contracting program";

// NVDA's first browse mode line on the default trail, from CI: the inline
// crumbs share one line, which ends inside the current page name.
const firstLine =
  "Breadcrumbs,,, navigation landmark, list, with 4 items, visited, same page, link, Home, visited, same page, link, Federal Contracting, visited, same page, link, Contracting assistance programs, current page, Economically disadvantaged women-owned small";

/**
 * Negative controls for the landmark and list parsers the native breadcrumb
 * checks rely on.
 * Scenario: phrase logs with and without the landmark name, the navigation
 * role and a list of four items.
 * Expected: only the name and the role spoken together pass, never a name
 * taken from the fixture text, and only a list of four items passes.
 */
describe("navigation landmark and list", { tags: ["control"] }, () => {
  test("[BC-N01] Each NVDA and VoiceOver landmark announcement passes the landmark check", () => {
    expect(
      announcesLandmark(
        ["Breadcrumbs,, navigation landmark", "list with 4 items"],
        "Breadcrumbs",
      ),
    ).toBe(true);
    expect(announcesLandmark(["navigation, Breadcrumbs"], "Breadcrumbs")).toBe(
      true,
    );
  });

  test("[BC-N01] A landmark name without the navigation role fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Breadcrumbs", "list 4 items", "Home, link"],
        "Breadcrumbs",
      ),
    ).toBe(false);
  });

  test("[BC-N01] A landmark name from the fixture text fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Before breadcrumbs, button", "Reader probe, navigation landmark"],
        "Breadcrumbs",
      ),
    ).toBe(false);
  });

  test("[BC-N01] A list of four items announced by NVDA or VoiceOver passes the list announcement check", () => {
    expect(announcesListOfFour(["list with 4 items", "Home, link"])).toBe(true);
    expect(announcesListOfFour(["list 4 items"])).toBe(true);
  });

  test("[BC-N01] A list of another length or a count without the list role fails the list announcement check", () => {
    expect(announcesListOfFour(["list with 3 items", "Home, link"])).toBe(
      false,
    );
    expect(announcesListOfFour(["list with 14 items"])).toBe(false);
    expect(announcesListOfFour(["4 items", "Home, link"])).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak a label with and without the link role,
 * or with a current state.
 * Expected: a role or state passes only when spoken apart from the label
 * and, in speech that reads several labels, between the label before it
 * and its own.
 */
describe("link role and current state", { tags: ["control"] }, () => {
  test("[BC-N02] A current page announced by NVDA or VoiceOver passes the current state check", () => {
    expect(
      spokenCurrentState(["out of link", `current page ${current}`], current),
    ).toEqual(["current"]);
    expect(spokenCurrentState([`${current}, current page`], current)).toEqual([
      "current",
    ]);
  });

  test("[BC-N02] A current page without its state fails the current state check", () => {
    expect(spokenCurrentState([current], current)).toEqual([]);
    expect(
      spokenCurrentState(["Probe destination"], "Probe destination"),
    ).toEqual([]);
  });

  test("[BC-N02] A current state spoken before another label fails the current state check", () => {
    expect(
      spokenCurrentState(
        [`current page, link, Contracting assistance programs, ${current}`],
        current,
      ),
    ).toEqual([]);
  });

  test("[BC-N01] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["Probe first link"], "Probe first link")).toEqual(
      [],
    );
    expect(spokenLinkRole(["Home, link"], "Home")).toEqual(["link"]);
  });
});

/**
 * Scenario: cursor steps that reach a label, pass a longer label containing
 * it, speak only a list number, or never reach it.
 * Expected: the speech ends at the first step that reads the label itself,
 * so a list announced later is never attributed to it, and steps that speak
 * only a number are passed over.
 */
describe("label attribution", { tags: ["control"] }, () => {
  test("[BC-N02] A VoiceOver walk that stops on each list number passes the label attribution check", () => {
    const reading = speechUntilLabel(
      [
        ["Reader probe navigation"],
        ["list 4 items"],
        ["1"],
        ["link Probe first link"],
        ["2"],
        ["link Probe second link"],
        ["3"],
        ["link Probe third link"],
        ["4"],
        ["Probe destination, current page"],
      ],
      "Probe destination",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.line).toEqual(["Probe destination, current page"]);
  });

  test("[BC-N02] A current page name holding a link label fails the attribution check", () => {
    expect(
      speechUntilLabel([["list with 4 items", current]], "Federal Contracting"),
    ).toMatchObject({ reached: false });
  });

  test("[BC-N01] A list announced after the link fails the list announcement check", () => {
    const reading = speechUntilLabel(
      [["Home, link"], ["list 4 items", "Federal Contracting, link"]],
      "Home",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListOfFour(reading.phrases)).toBe(false);
  });

  test("[BC-N01] A list announced up to the link passes the list announcement check", () => {
    const reading = speechUntilLabel(
      [["list 4 items"], ["Home, link"], ["Federal Contracting, link"]],
      "Home",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual(["list 4 items", "Home, link"]);
    expect(announcesListOfFour(reading.phrases)).toBe(true);
  });
});

/**
 * Scenario: NVDA browse mode lines that read several crumbs, end inside the
 * current page name, or continue it on the next line.
 * Expected: each crumb keeps only the role and states spoken between the
 * label before it and its own name, and a next line joins the current page
 * name only when it repeats the words spoken before the name.
 */
describe("NVDA lines", { tags: ["control"] }, () => {
  test("[BC-N01] A link role spoken before the link on a line of crumbs passes the link role check", () => {
    const reading = speechUntilLabel([[firstLine]], "Home");
    expect(reading).toMatchObject({ reached: true, line: [firstLine] });
    expect(announcesLandmark(reading.phrases, "Breadcrumbs")).toBe(true);
    expect(announcesListOfFour(reading.phrases)).toBe(true);
    expect(spokenLinkRole(reading.line, "Home")).toEqual(["link"]);
  });

  test("[BC-N01] A link role spoken only after the link on a line of crumbs fails the link role check", () => {
    expect(
      spokenLinkRole(
        [
          "Breadcrumbs, navigation landmark, list, with 4 items, Home, link, Federal Contracting, link",
        ],
        "Home",
      ),
    ).toEqual([]);
  });

  test("[BC-N02] A line that ends inside the current page name fails the attribution check", () => {
    expect(speechUntilLabel([[firstLine]], current)).toMatchObject({
      reached: false,
    });
  });

  test("[BC-N02] A current page name continued on a next line repeating its state passes the current state check", () => {
    const reading = speechUntilLabel(
      [[firstLine], ["current page, business federal contracting program"]],
      current,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(speaksName(reading.line, current)).toBe(true);
    expect(spokenCurrentState(reading.line, current)).toEqual(["current"]);

    const metadata = speechUntilLabel(
      [
        [
          "Breadcrumbs, navigation landmark, list, with 4 items, link, Home, link, Federal Contracting, link, Contracting assistance programs, current page, Women-owned small business federal",
        ],
        ["current page, contracting program"],
      ],
      metadataCurrent,
    );
    expect(metadata).toMatchObject({ reached: true });
    expect(speaksName(metadata.line, metadataCurrent)).toBe(true);
    expect(spokenCurrentState(metadata.line, metadataCurrent)).toEqual([
      "current",
    ]);
  });

  test("[BC-N02] A next line that repeats words the line before did not speak fails the attribution check", () => {
    expect(
      speechUntilLabel(
        [
          [
            "link, Contracting assistance programs, Economically disadvantaged women-owned small",
          ],
          ["current page, business federal contracting program"],
        ],
        current,
      ),
    ).toMatchObject({ reached: false });
  });

  test("[BC-N02] A current page name continued on the next line without a current state fails the current state check", () => {
    const reading = speechUntilLabel(
      [
        [
          "link, Contracting assistance programs, Economically disadvantaged women-owned small",
        ],
        ["business federal contracting program"],
      ],
      current,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(spokenCurrentState(reading.line, current)).toEqual([]);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver landmark or list group, a
 * link, the fixture heading or empty speech.
 * Expected: only a landmark or list reached before its first link needs
 * interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[BC-N01] A VoiceOver landmark or list group read without a link passes the group interaction check", () => {
    expect(awaitsInteraction([["Breadcrumbs, navigation"]])).toBe(true);
    expect(awaitsInteraction([["list 4 items"]])).toBe(true);
  });

  test("[BC-N01] A read link, fixture text or empty speech fails the group interaction check", () => {
    expect(awaitsInteraction([["navigation", "Home, link"]])).toBe(false);
    expect(awaitsInteraction([["Breadcrumb test, heading level 1"]])).toBe(
      false,
    );
    expect(awaitsInteraction([[]])).toBe(false);
  });
});
