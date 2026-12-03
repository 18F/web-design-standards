import { describe, expect, test } from "vitest";
import { spokenExpandedState } from "#support/native/speech.mjs";
import { titles } from "#components/usa-accordion/assertions.mjs";
import {
  expectAccordionButtonSpeech,
  expectStateChangeSpeech,
} from "#components/usa-accordion/speech.mjs";

const first = "First Amendment";
const second = "Second Amendment";
const expectFirstExpanded = (phrase) =>
  expectAccordionButtonSpeech([phrase], first, "expanded");

/**
 * Negative controls for the native speech parsers. Each test names the first
 * native check that relies on the parser behavior it pins down.
 *
 * Scenario: feed recorded and hand-written screen reader phrases for a
 * focused accordion button to the name, role and state parser.
 * Expected: real NVDA and VoiceOver phrasings pass; speech with a missing,
 * wrong or ambiguous name, role or state fails.
 */
describe("announced name, role and state", { tags: ["control"] }, () => {
  test("[AC-N01] The NVDA expanded button phrase passes the button announcement check", () => {
    expectFirstExpanded("First Amendment  button  expanded");
  });

  test("[AC-N01] The VoiceOver expanded button phrase passes the button announcement check", () => {
    expectFirstExpanded("First Amendment, expanded, button");
  });

  test("[AC-N01] Heading context before the button passes the button announcement check", () => {
    expectFirstExpanded("heading level 4, First Amendment, button, expanded");
  });

  test("[AC-N02] The collapsed button phrase passes the button announcement check", () => {
    expectAccordionButtonSpeech(
      ["Second Amendment, collapsed, button"],
      second,
      "collapsed",
    );
  });

  test("[AC-N01] Empty speech fails the button announcement check", () => {
    expect(() => expectAccordionButtonSpeech([], first, "expanded")).toThrow();
  });

  test("[AC-N01] Blank speech fails the button announcement check", () => {
    expect(() =>
      expectAccordionButtonSpeech(["", "  "], first, "expanded"),
    ).toThrow();
  });

  test("[AC-N01] A different button name fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded("Second Amendment, button, expanded"),
    ).toThrow();
  });

  test("[AC-N01] Speech without a button role fails the button announcement check", () => {
    expect(() => expectFirstExpanded("First Amendment, expanded")).toThrow();
  });

  test("[AC-N01] A toggle button role fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded("First Amendment, toggle button, expanded"),
    ).toThrow();
  });

  test("[AC-N01] A menu button role fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded("First Amendment, menu button, expanded"),
    ).toThrow();
  });

  test("[AC-N01] Speech without a state fails the button announcement check", () => {
    expect(() => expectFirstExpanded("First Amendment, button")).toThrow();
  });

  test("[AC-N01] The opposite state fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded("First Amendment, button, collapsed"),
    ).toThrow();
  });

  test("[AC-N01] Speech with both expanded and collapsed fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded("First Amendment, button, collapsed, expanded"),
    ).toThrow();
  });

  test("[AC-N01] Speech that also names another button fails the button announcement check", () => {
    expect(() =>
      expectFirstExpanded(
        "First Amendment, button, expanded, Second Amendment, button",
      ),
    ).toThrow();
  });

  test("[AC-N02] A not expanded phrase read as collapsed passes the state change check", () => {
    expect(
      spokenExpandedState(["Second Amendment, not expanded"], second, titles),
      "Spoken state",
    ).toEqual(["collapsed"]);
  });
});

/**
 * Scenario: feed phrases spoken after Enter or Space toggles a button to the
 * state change parser.
 * Expected: speech of the new state alone passes; empty speech, speech
 * without a state, the old state, both states or another button's name
 * fails.
 */
describe("announced state change", { tags: ["control"] }, () => {
  test("[AC-N02] A state-only expanded phrase passes the state change check", () => {
    expectStateChangeSpeech(["expanded"], second, "expanded");
  });

  test("[AC-N03] A state-only collapsed phrase passes the state change check", () => {
    expectStateChangeSpeech(["collapsed"], first, "collapsed");
  });

  test("[AC-N02] Empty speech fails the state change check", () => {
    expect(() => expectStateChangeSpeech([], second, "expanded")).toThrow();
  });

  test("[AC-N02] Speech without a state fails the state change check", () => {
    expect(() =>
      expectStateChangeSpeech(["Second Amendment, button"], second, "expanded"),
    ).toThrow();
  });

  test("[AC-N02] The old state fails the state change check", () => {
    expect(() =>
      expectStateChangeSpeech(["collapsed"], second, "expanded"),
    ).toThrow();
  });

  test("[AC-N02] A state spoken with another button's name fails the state change check", () => {
    expect(() =>
      expectStateChangeSpeech(
        ["Third Amendment, expanded"],
        second,
        "expanded",
      ),
    ).toThrow();
  });

  test("[AC-N03] Speech with both states fails the state change check", () => {
    expect(() =>
      expectStateChangeSpeech(["expanded collapsed"], first, "collapsed"),
    ).toThrow();
  });
});
