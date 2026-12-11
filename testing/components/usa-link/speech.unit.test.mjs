import { describe, expect, test } from "vitest";
import { spokenLinkWords } from "#components/usa-link/speech.mjs";

/**
 * Negative controls for the link announcement parser the native link checks
 * rely on.
 * Scenario: phrase logs that speak a link label with and without the link
 * role, alone and inside a longer label.
 * Expected: the role passes only when spoken apart from the link's label
 * and no other link is named.
 */
describe("link role", { tags: ["control"] }, () => {
  test("[LK-N01] Each NVDA and VoiceOver link announcement passes the link role check", () => {
    expect(spokenLinkWords(["link, a text link"], "a text link")).toEqual([
      "link",
    ]);
    expect(spokenLinkWords(["a text link, link"], "a text link")).toEqual([
      "link",
    ]);
  });

  test("[LK-N01] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkWords(["a text link"], "a text link")).toEqual([]);
  });

  test("[LK-N01] A longer label that contains the link's label fails the link role check", () => {
    expect(
      spokenLinkWords(
        ["a text link on a dark background, link"],
        "a text link",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that speak an external link with and without its
 * hidden label, and the sentence around it.
 * Expected: "external" passes only when spoken apart from a label that holds
 * the word, and never from the text around the links.
 */
describe("hidden external label", { tags: ["control"] }, () => {
  test("[LK-N02] An external link announced by NVDA or VoiceOver passes the hidden label check", () => {
    expect(
      spokenLinkWords(["link, External.external website"], "external website"),
    ).toEqual(["external", "link"]);
    expect(spokenLinkWords(["External.This, link"], "This")).toEqual([
      "external",
      "link",
    ]);
    expect(
      spokenLinkWords(["External.probe link", "link"], "probe link"),
    ).toEqual(["external", "link"]);
  });

  test("[LK-N02] The word external in a label alone fails the hidden label check", () => {
    expect(
      spokenLinkWords(["external website, link"], "external website"),
    ).toEqual(["link"]);
  });

  test("[LK-N02-dark] The sentence after the alternate link fails the hidden label check", () => {
    expect(
      spokenLinkWords(
        [
          "This, link",
          "is an alternate external text link on a dark background.",
        ],
        "This",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs that speak the new-tab link with and without the
 * new tab words, and the sentence that holds the same words.
 * Expected: "opens in a new tab" passes only when the link announcement
 * speaks it, counted once and apart from "external".
 */
describe("new tab label", { tags: ["control"] }, () => {
  test("[LK-N03] A new-tab link announced by NVDA or VoiceOver passes the new tab check", () => {
    expect(
      spokenLinkWords(
        ["link, External, opens in a new tab.external website"],
        "external website",
      ),
    ).toEqual(["opens in a new tab", "external", "link"]);
    expect(
      spokenLinkWords(
        ["External, opens in a new tab.external website, link"],
        "external website",
      ),
    ).toEqual(["opens in a new tab", "external", "link"]);
  });

  test("[LK-N03] A same-tab announcement fails the new tab check", () => {
    expect(
      spokenLinkWords(["External.external website, link"], "external website"),
    ).not.toContain("opens in a new tab");
  });

  test("[LK-N03] The sentence around the new-tab link fails the new tab check", () => {
    expect(
      spokenLinkWords(
        [
          "This is a link that opens in a new tab and goes to an",
          "external website, link",
        ],
        "external website",
      ),
    ).toEqual([]);
  });
});
