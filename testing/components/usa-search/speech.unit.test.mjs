import { describe, expect, test } from "vitest";
import {
  expectButtonSpeech,
  expectFieldSpeech,
} from "#components/usa-search/speech.mjs";

/**
 * Negative and positive controls for the native speech parsers. Each test
 * names the first native check that relies on the parser behavior it pins
 * down.
 *
 * Scenario: feed hand-written NVDA and VoiceOver phrasings for the focused
 * search field to the field parser.
 * Expected: the readers' phrasings pass; speech with a missing or different
 * name, no edit role or a button role fails.
 */
describe("field announcement", { tags: ["control"] }, () => {
  test("[SR-N01] The NVDA field phrase passes the field announcement check", () => {
    expectFieldSpeech(
      [
        "Default (Spanish) search component  region  search landmark",
        "Buscar  edit",
      ],
      "Buscar",
    );
  });

  test("[SR-N01] The VoiceOver field phrase passes the field announcement check", () => {
    expectFieldSpeech(["Buscar, search text field"], "Buscar");
  });

  test("[SR-N01] Empty speech fails the field announcement check", () => {
    expect(() => expectFieldSpeech([], "Buscar")).toThrow(/^Field name/);
  });

  test("[SR-N01] A region name alone fails the field announcement check", () => {
    expect(() =>
      expectFieldSpeech(
        ["Search component, region, search text field"],
        "Buscar",
      ),
    ).toThrow(/^Field name/);
  });

  test("[SR-N01] Speech without an edit role fails the field announcement check", () => {
    expect(() => expectFieldSpeech(["Buscar"], "Buscar")).toThrow(
      /^Field role/,
    );
  });

  test("[SR-N01] The button's speech fails the field announcement check", () => {
    expect(() => expectFieldSpeech(["Buscar  button"], "Buscar")).toThrow(
      /^Field role/,
    );
  });

  test("[SR-N01] Speech with a button role fails the field announcement check", () => {
    expect(() =>
      expectFieldSpeech(
        ["Buscar, search text field", "Buscar, button"],
        "Buscar",
      ),
    ).toThrow(/^Button role/);
  });
});

/**
 * Scenario: feed hand-written NVDA and VoiceOver phrasings for the focused
 * search button to the button parser.
 * Expected: the readers' phrasings pass; speech with a missing or different
 * name, no button role or an edit role fails.
 */
describe("button announcement", { tags: ["control"] }, () => {
  test("[SR-N02] The NVDA button phrase passes the button announcement check", () => {
    expectButtonSpeech(["Buscar  button"], "Buscar");
  });

  test("[SR-N02] The VoiceOver button phrase passes the button announcement check", () => {
    expectButtonSpeech(["Buscar, button"], "Buscar");
  });

  test("[SR-N02] Empty speech fails the button announcement check", () => {
    expect(() => expectButtonSpeech([], "Buscar")).toThrow(/^Button name/);
  });

  test("[SR-N02] An unnamed button fails the button announcement check", () => {
    expect(() => expectButtonSpeech(["button"], "Buscar")).toThrow(
      /^Button name/,
    );
  });

  test("[SR-N02] Speech without a button role fails the button announcement check", () => {
    expect(() => expectButtonSpeech(["Buscar"], "Buscar")).toThrow(
      /^Button role/,
    );
  });

  test("[SR-N02] Speech with an edit role fails the button announcement check", () => {
    expect(() =>
      expectButtonSpeech(
        ["Buscar, search text field", "Buscar, button"],
        "Buscar",
      ),
    ).toThrow(/^Field role/);
  });
});
