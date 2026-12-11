import { describe, expect, test } from "vitest";
import {
  hasSliderRole,
  spokenValueTexts,
} from "#components/usa-range-slider/speech.mjs";

/**
 * Controls for the native speech parsers. Each test names the native check
 * whose speech expectation relies on the parser behavior it pins down.
 * Scenario: NVDA and VoiceOver slider speech with and without a role word.
 * Expected: the slider role check finds the role only when it is spoken
 * apart from the label and hint, which both contain "slider".
 */
describe("slider role", { tags: ["control"] }, () => {
  test("[RS-N01] Speech with the slider role word passes the role check", () => {
    expect(
      hasSliderRole([
        "Range slider",
        "slider",
        "20 of 100",
        "Move the slider to change the value",
      ]),
    ).toBe(true);
    expect(hasSliderRole(["Range slider, 20 of 100, slider"])).toBe(true);
  });

  test("[RS-N01] Speech with only the label and hint fails the role check", () => {
    expect(
      hasSliderRole([
        "Range slider",
        "20 of 100",
        "Move the slider to change the value",
      ]),
    ).toBe(false);
    expect(hasSliderRole([])).toBe(false);
  });
});

/**
 * Scenario: speech holding the USWDS value text, with and without the unit
 * and preposition options, a bare number, or several value texts.
 * Expected: the value text check reads only USWDS value texts and keeps
 * every one, so the native test can reject stale or mixed speech.
 */
describe("value text", { tags: ["control"] }, () => {
  test("[RS-N01] The value text passes the value text check", () => {
    expect(spokenValueTexts(["Range slider", "slider", "20 of 100"])).toEqual([
      "20 of 100",
    ]);
  });

  test("[RS-N03] A unit or preposition value text passes the value text check", () => {
    expect(spokenValueTexts(["20 percent of 100"])).toEqual([
      "20 percent of 100",
    ]);
    expect(spokenValueTexts(["20 de 100"])).toEqual(["20 de 100"]);
  });

  test("[RS-N02] A bare number or empty speech fails the value text check", () => {
    expect(spokenValueTexts(["Range slider", "slider", "30"])).toEqual([]);
    expect(spokenValueTexts([])).toEqual([]);
  });

  test("[RS-N02] Speech with stale and new value texts fails the value text check", () => {
    expect(spokenValueTexts(["20 of 100", "30 of 100"])).toEqual([
      "20 of 100",
      "30 of 100",
    ]);
  });
});
