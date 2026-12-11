import { describe, expect, test } from "vitest";
import { signupMessages } from "#components/usa-footer/fixture.mjs";
import {
  announcesLandmark,
  announcesListOf,
  awaitsInteraction,
  fieldSpeech,
  speaksReply,
  speechUntilLink,
  spokenLinkRole,
} from "#components/usa-footer/speech.mjs";

/**
 * Negative and positive controls for the landmark parser the native footer
 * checks rely on.
 * Scenario: phrase logs with and without a landmark role and name.
 * Expected: only the role, and the name when given, spoken together pass,
 * never a role taken from the name or the fixture text.
 */
describe("landmarks", { tags: ["control"] }, () => {
  test("[FT-N01] Each NVDA and VoiceOver footer announcement passes the landmark check", () => {
    expect(
      announcesLandmark(
        ["content info landmark", "Return to top, link"],
        "contentinfo",
      ),
    ).toBe(true);
    expect(
      announcesLandmark(
        ["content information", "Return to top, link"],
        "contentinfo",
      ),
    ).toBe(true);
  });

  test("[FT-N01] Fixture text without the footer role fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Page content comes before the footer.", "Return to top, link"],
        "contentinfo",
      ),
    ).toBe(false);
    expect(
      announcesLandmark(["Footer test, heading level 1"], "contentinfo"),
    ).toBe(false);
  });

  test("[FT-N02] Each NVDA and VoiceOver navigation announcement passes the landmark check", () => {
    expect(
      announcesLandmark(
        ["Footer navigation, navigation landmark", "list with 4 items"],
        "navigation",
        "Footer navigation",
      ),
    ).toBe(true);
    expect(
      announcesLandmark(
        ["navigation, Footer navigation"],
        "navigation",
        "Footer navigation",
      ),
    ).toBe(true);
  });

  test("[FT-N02] A navigation role only from the landmark name fails the landmark check", () => {
    expect(
      announcesLandmark(
        ["Footer navigation", "list 4 items", "<Primary link>, link"],
        "navigation",
        "Footer navigation",
      ),
    ).toBe(false);
    expect(
      announcesLandmark(
        ["Reader probe, navigation landmark"],
        "navigation",
        "Footer navigation",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs that announce lists of different sizes, or speak
 * the word "list" only in fixture text.
 * Expected: only a list role with the expected item count passes.
 */
describe("list size", { tags: ["control"] }, () => {
  test("[FT-N02] Each NVDA and VoiceOver list of four items passes the list check", () => {
    expect(announcesListOf(["list with 4 items"], 4)).toBe(true);
    expect(announcesListOf(["list 4 items"], 4)).toBe(true);
  });

  test("[FT-N02] A list of another size fails the list check", () => {
    expect(announcesListOf(["list with 5 items"], 4)).toBe(false);
    expect(announcesListOf(["4 items", "<Primary link>, link"], 4)).toBe(false);
  });
});

/**
 * Scenario: cursor steps that reach a link, pass another link, or never
 * reach it, and a link role spoken apart from or within a label.
 * Expected: the speech ends at the first step that reads the link itself,
 * and only a role spoken apart from every label counts.
 */
describe("link attribution and role", { tags: ["control"] }, () => {
  test("[FT-N01] Speech up to the step that reads the link passes the reading check", () => {
    const reading = speechUntilLink(
      [["content info landmark"], ["Return to top, link"], ["<Primary link>"]],
      "Return to top",
    );
    expect(reading).toEqual({
      reached: true,
      phrases: ["content info landmark", "Return to top, link"],
    });
  });

  test("[FT-N02] A step that reads another link fails the reading check", () => {
    expect(
      speechUntilLink([["Return to top, link"]], "<Primary link>"),
    ).toMatchObject({ reached: false });
    expect(
      speechUntilLink([["Probe first link, link"]], "Probe last link"),
    ).toMatchObject({ reached: false });
  });

  test("[FT-N01] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["<Primary link>"], "<Primary link>")).toEqual([]);
    expect(spokenLinkRole(["<Primary link>, link"], "<Primary link>")).toEqual([
      "link",
    ]);
  });

  test("[FT-N02] A link role spoken with another link's name fails the link role check", () => {
    expect(
      spokenLinkRole(
        ["Return to top", "<Primary link>, link"],
        "Return to top",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver landmark or list group, a
 * link, fixture text or empty speech.
 * Expected: only a landmark or list reached before its link needs
 * interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[FT-N01] A VoiceOver landmark or list group read without a link passes the group interaction check", () => {
    expect(awaitsInteraction([["content information"]])).toBe(true);
    expect(awaitsInteraction([["Footer navigation, navigation"]])).toBe(true);
    expect(awaitsInteraction([["list 4 items"]])).toBe(true);
  });

  test("[FT-N01] A read link, fixture text or empty speech fails the group interaction check", () => {
    expect(
      awaitsInteraction([["content information", "Return to top, link"]]),
    ).toBe(false);
    expect(awaitsInteraction([["Page content comes before the footer."]])).toBe(
      false,
    );
    expect(awaitsInteraction([["Footer navigation"]])).toBe(false);
    expect(awaitsInteraction([[]])).toBe(false);
  });
});

/**
 * Scenario: phrase logs for the sign-up reply with its email address as
 * written, read out as NVDA reads it, cut short or naming another address.
 * Expected: only the whole reply with the submitted address passes.
 */
describe("reply", { tags: ["control"] }, () => {
  const reply = signupMessages.thanks("name@example.com");

  test("[FT-N03] The reply with its address as written or read out by NVDA passes the reply check", () => {
    expect(speaksReply([reply], reply)).toBe(true);
    expect(
      speaksReply(
        ["Thanks for signing up. Updates will go to name at example dot com."],
        reply,
      ),
    ).toBe(true);
  });

  test("[FT-N03] A reply without its address or with another address fails the reply check", () => {
    expect(
      speaksReply(["Thanks for signing up. Updates will go to"], reply),
    ).toBe(false);
    expect(speaksReply(["name at example dot com"], reply)).toBe(false);
    expect(
      speaksReply(
        ["Thanks for signing up. Updates will go to other at example dot com."],
        reply,
      ),
    ).toBe(false);
    expect(
      speaksReply([signupMessages.thanks("name@example.gov")], reply),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs for the sign-up field returned to after an error,
 * with and without the label, the error, the edit role and the invalid
 * state.
 * Expected: the error and the label are each found only when spoken, the
 * label never from inside the error, and states never from either text.
 */
describe("field error", { tags: ["control"] }, () => {
  const label = "Your email address";
  const error = signupMessages.empty;

  test("[FT-N04] Each NVDA and VoiceOver field error announcement passes the field error check", () => {
    expect(
      fieldSpeech([`${label}, edit, invalid entry, ${error}`], label, error),
    ).toEqual({ error: true, label: true, states: ["edit", "invalid"] });
    expect(
      fieldSpeech(
        [`${label}, invalid data, ${error}, edit text`],
        label,
        error,
      ),
    ).toEqual({ error: true, label: true, states: ["edit", "invalid"] });
  });

  test("[FT-N04] An error spoken without the field label fails the field error check", () => {
    expect(
      fieldSpeech([`edit, invalid entry, ${error}`], label, error),
    ).toMatchObject({ error: true, label: false });
  });

  test("[FT-N04] A field spoken without its error or invalid state fails the field error check", () => {
    expect(fieldSpeech([`${label}, edit`], label, error)).toEqual({
      error: false,
      label: true,
      states: ["edit"],
    });
  });
});
