import { describe, expect, test } from "vitest";
import { headerExpandedState } from "#components/usa-header/speech.mjs";
import { speaksName } from "#support/native/speech.mjs";

/**
 * Negative controls for the speech parser the native state checks rely on.
 * Each test carries the ID of the native check whose assertion depends on it.
 * Scenario: phrase logs where the state is spoken with another control, with
 * a longer name, on its own, twice or not at all.
 * Expected: only a state spoken with the named control, or alone after it,
 * reaches the check, and contradictory states both reach it.
 */
describe("expanded state attribution", { tags: ["control"] }, () => {
  test("[HD-N01] Expanded state spoken with a different named control fails the expanded state check", () => {
    expect(
      headerExpandedState(
        ["<Section>, button, expanded", "<Current section>, button"],
        "<Current section>",
      ),
    ).toEqual([]);
  });

  test("[HD-N01] A longer name containing the target name fails the expanded state check", () => {
    expect(
      headerExpandedState(["<Current section>, button, expanded"], "<Section>"),
    ).toEqual([]);
  });

  test("[HD-N01] A state-only announcement for the focused control passes the expanded state check", () => {
    expect(headerExpandedState(["expanded"], "<Current section>")).toEqual([
      "expanded",
    ]);
  });

  test("[HD-N01] A contradictory pair of announcements fails the expanded state check", () => {
    expect(
      headerExpandedState(["collapsed", "expanded"], "<Current section>"),
    ).toEqual(["collapsed", "expanded"]);
  });

  test("[HD-N03] Empty speech or a state word in the name fails the expanded state check", () => {
    expect(headerExpandedState([], "Menu")).toEqual([]);
    expect(headerExpandedState(["Menu, button"], "Menu")).toEqual([]);
    expect(
      headerExpandedState(["Expanded view, button"], "Expanded view"),
    ).toEqual([]);
  });

  test("[HD-N03] A state spoken with the Close button fails the expanded state check", () => {
    expect(
      headerExpandedState(["Menu, button", "Close, button, expanded"], "Menu"),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that say collapsed or not expanded for the named
 * submenu button.
 * Expected: each phrase counts as collapsed only, never also as expanded.
 */
describe("collapsed state phrases", { tags: ["control"] }, () => {
  test("[HD-N01] The phrase collapsed passes the expanded state check", () => {
    expect(
      headerExpandedState(
        ["<Current section>, button, collapsed"],
        "<Current section>",
      ),
    ).toEqual(["collapsed"]);
  });

  test("[HD-N01] The phrase not expanded passes the expanded state check", () => {
    expect(
      headerExpandedState(
        ["less Current section greater, button, not expanded"],
        "<Current section>",
      ),
    ).toEqual(["collapsed"]);
  });
});

/**
 * Scenario: phrase logs that speak the target name inside a longer word, as
 * whole words, with the story's angle brackets read aloud or dropped, and
 * only in part.
 * Expected: the spoken name check passes only for the whole name in whole
 * words.
 */
describe("spoken names", { tags: ["control"] }, () => {
  test("[HD-N02] The spoken name check accepts whole words and rejects a name inside a longer word", () => {
    expect(speaksName(["Closed captions, button"], "Close")).toBe(false);
    expect(speaksName(["Menus, button"], "Menu")).toBe(false);
    expect(speaksName(["Close, button"], "Close")).toBe(true);
  });

  test("[HD-N01] The spoken name check accepts angle brackets spoken or dropped and rejects a partial name", () => {
    expect(
      speaksName(["less Current section greater, button"], "<Current section>"),
    ).toBe(true);
    expect(speaksName(["Current section, button"], "<Current section>")).toBe(
      true,
    );
    expect(speaksName(["Section, button"], "<Current section>")).toBe(false);
  });
});
