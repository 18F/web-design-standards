import { describe, expect, test } from "vitest";
import { announcesListWithItems } from "#support/native/speech.mjs";
import {
  announcesLandmark,
  awaitsInteraction,
  ellipsisItem,
  listReading,
  speechUntilControl,
  spokenControlRole,
  spokenCurrentState,
  spokenPageMessages,
} from "#components/usa-pagination/speech.mjs";

/**
 * Negative controls for the landmark parser the native pagination checks
 * rely on.
 * Scenario: phrase logs with and without the landmark name and the
 * navigation role.
 * Expected: only the name and the role spoken together pass, never a name
 * taken from the fixture text or a role from another landmark.
 */
describe("navigation landmark", { tags: ["control"] }, () => {
  test("[PG-N01] Each NVDA and VoiceOver landmark announcement passes the landmark check", () => {
    expect(
      announcesLandmark(
        ["Pagination,,, navigation landmark", "list with 9 items"],
        "Pagination",
      ),
    ).toBe(true);
    expect(announcesLandmark(["navigation, Pagination"], "Pagination")).toBe(
      true,
    );
  });

  test("[PG-N01] A landmark name without the navigation role fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Pagination", "list 9 items", "Previous page, link"],
        "Pagination",
      ),
    ).toBe(false);
  });

  test("[PG-N01] A name from fixture text or another landmark fails the landmark check", () => {
    expect(
      announcesLandmark(
        [
          "Pagination test, heading level 1",
          "Before paginations, button",
          "Reader probe, navigation landmark",
        ],
        "Pagination",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak a control name with and without a link
 * or button role, or with a current state, beside names that contain it.
 * Expected: a role or state passes only when spoken apart from the
 * control's name, no other control is named and no other role is spoken.
 */
describe("control role and current state", { tags: ["control"] }, () => {
  test("[PG-N02] A current page announced by NVDA or VoiceOver passes the current state check", () => {
    expect(
      spokenCurrentState(["Page 10, link, current page"], "Page 10"),
    ).toEqual(["current"]);
    expect(
      spokenCurrentState(["current page, button, Page 10"], "Page 10"),
    ).toEqual(["current"]);
  });

  test("[PG-N02] A current state spoken with another page's name fails the current state check", () => {
    expect(
      spokenCurrentState(
        ["Page 9, link", "Page 10, link, current page"],
        "Page 9",
      ),
    ).toEqual([]);
    expect(
      spokenCurrentState(["Page 10, link, current page"], "Page 1"),
    ).toEqual([]);
  });

  test("[PG-N01] A link or button role spoken apart from the name passes the role check", () => {
    expect(
      spokenControlRole(["Last page, page 24, link"], "Last page, page 24"),
    ).toEqual(["link"]);
    expect(spokenControlRole(["button, Page 1"], "Page 1")).toEqual(["button"]);
  });

  test("[PG-N01] Speech with no role, a longer name or both roles fails the role check", () => {
    expect(spokenControlRole(["Previous page"], "Previous page")).toEqual([]);
    expect(spokenControlRole(["Last page, page 24, link"], "Page 24")).toEqual(
      [],
    );
    expect(spokenControlRole(["Page 1, link, button"], "Page 1")).toEqual([
      "link",
      "button",
    ]);
  });
});

/**
 * Scenario: cursor steps that reach a control, pass a longer name
 * containing it, or announce the list after it.
 * Expected: the speech ends at the first step that reads the control
 * itself, so a list announced later is never attributed to it.
 */
describe("control attribution", { tags: ["control"] }, () => {
  test("[PG-N01] A probe page or a longer page number fails the page 1 attribution check", () => {
    expect(
      speechUntilControl(
        [["list 3 items", "Probe page 1, link"], ["Page 10, link"]],
        "Page 1",
      ),
    ).toMatchObject({ reached: false });
  });

  test("[PG-N01] A list announced after the control fails the list announcement check", () => {
    const reading = speechUntilControl(
      [["Previous page, link"], ["list 9 items", "Page 1, link"]],
      "Previous page",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(announcesListWithItems(reading.phrases, 9)).toBe(false);
  });

  test("[PG-N01] A landmark and list announced up to the control passes the attribution check", () => {
    const reading = speechUntilControl(
      [
        ["Pagination, navigation"],
        ["list 9 items"],
        ["Previous page, link"],
        ["Page 1, link"],
      ],
      "Previous page",
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toEqual([
      "Pagination, navigation",
      "list 9 items",
      "Previous page, link",
    ]);
    expect(announcesLandmark(reading.phrases, "Pagination")).toBe(true);
    expect(announcesListWithItems(reading.phrases, 9)).toBe(true);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver landmark or list group, a
 * control, the fixture heading or empty speech.
 * Expected: only a landmark or list reached before its first control needs
 * interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[PG-N01] A VoiceOver landmark or list group read without a control passes the group interaction check", () => {
    expect(awaitsInteraction([["Pagination, navigation"]])).toBe(true);
    expect(awaitsInteraction([["list 9 items"]])).toBe(true);
  });

  test("[PG-N01] A read control, an ellipsis item, fixture text or empty speech fails the group interaction check", () => {
    expect(awaitsInteraction([["navigation", "Previous page, link"]])).toBe(
      false,
    );
    expect(
      awaitsInteraction([["ellipsis indicating non-visible pages, list"]]),
    ).toBe(false);
    expect(awaitsInteraction([["Pagination test, heading level 1"]])).toBe(
      false,
    );
    expect(awaitsInteraction([[]])).toBe(false);
  });
});

/**
 * Scenario: cursor steps through part of a pagination list that read an
 * ellipsis item by its name, its glyph or both, inside a page's speech, not
 * at all, or with a link or image role.
 * Expected: the ellipsis counts as one item in its place only when a step
 * that names no control speaks it, and any link, button, click or image
 * role spoken without a control's name is reported.
 */
describe("ellipsis items", { tags: ["control"] }, () => {
  test("[PG-N04] An ellipsis item read by its name or its glyph between two pages passes the ellipsis item check", () => {
    const expected = { items: ["page 1", ellipsisItem, "page 9"], strays: [] };
    expect(listReading([["link, Page 1"], ["…"], ["link, Page 9"]])).toEqual(
      expected,
    );
    expect(
      listReading([["Page 1, link"], ["dot dot dot"], ["Page 9, link"]]),
    ).toEqual(expected);
    expect(
      listReading([
        ["Page 1, link"],
        ["ellipsis indicating non-visible pages, group"],
        ["..."],
        ["Page 9, link"],
      ]),
    ).toEqual(expected);
  });

  test("[PG-N04] An ellipsis read with a page or not read at all fails the ellipsis item check", () => {
    expect(listReading([["link, Page 1, …"], ["link, Page 9"]]).items).toEqual([
      "page 1",
      "page 9",
    ]);
    expect(listReading([["Page 1, link"], [], ["Page 9, link"]]).items).toEqual(
      ["page 1", "page 9"],
    );
  });

  test("[PG-N04] An ellipsis item announced as a link or an unlabeled graphic fails the ellipsis item check", () => {
    expect(
      listReading([["Page 1, link"], ["…, link"], ["Page 9, link"]]),
    ).toEqual({ items: ["page 1", ellipsisItem, "page 9"], strays: ["link"] });
    expect(
      listReading([["Page 1, link"], ["unlabeled graphic"], ["Page 9, link"]]),
    ).toEqual({ items: ["page 1", "page 9"], strays: ["image"] });
  });
});

/**
 * Scenario: key captures after a page change that speak the new current
 * page, the status message, the results line or the message twice.
 * Expected: only the status message counts, once for each time it is
 * spoken, so a missing or repeated message fails.
 */
describe("page messages", { tags: ["control"] }, () => {
  test("[PG-N03] A status message spoken after the focused page passes the page message check", () => {
    expect(
      spokenPageMessages(["Page 11, button, current page", "Page 11 of 24"]),
    ).toEqual(["page 11 of 24"]);
  });

  test("[PG-N03] A focused page or results line without the message fails the page message check", () => {
    expect(
      spokenPageMessages([
        "Pagination, navigation landmark",
        "Page 11, button, current page",
        "Results 101 to 110 of 240",
      ]),
    ).toEqual([]);
  });

  test("[PG-N03] A message spoken twice fails the page message check", () => {
    expect(spokenPageMessages(["Page 11 of 24", "Page 11 of 24"])).toEqual([
      "page 11 of 24",
      "page 11 of 24",
    ]);
  });
});
