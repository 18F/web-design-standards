import { describe, expect, test } from "vitest";
import {
  expectDisclosureButtonSpeech,
  expectDisclosureStateChangeSpeech,
} from "#support/native/speech.mjs";
import {
  expectLanguageLinkSpeech,
  languagesButton,
} from "#components/usa-language-selector/speech.mjs";

const expectCollapsed = (phrase) =>
  expectDisclosureButtonSpeech([phrase], "collapsed", languagesButton);

/**
 * Negative and positive controls for the native speech parsers. Each test
 * names the first native check that relies on the parser behavior it pins
 * down.
 *
 * Scenario: feed hand-written NVDA and VoiceOver phrasings for the focused
 * Languages button to the name, role and state parser.
 * Expected: the readers' phrasings pass; speech with a missing, wrong or
 * ambiguous name, role or state fails.
 */
describe("announced name, role and state", { tags: ["control"] }, () => {
  test("[LN-N01] The NVDA collapsed button phrase passes the button announcement check", () => {
    expectCollapsed("Languages  button  collapsed");
  });

  test("[LN-N01] The VoiceOver collapsed button phrase passes the button announcement check", () => {
    expectCollapsed("Languages, collapsed, button");
  });

  test("[LN-N01] A not expanded phrase passes the button announcement check", () => {
    expectCollapsed("Languages, button, not expanded");
  });

  test("[LN-N01] Empty speech fails the button announcement check", () => {
    expect(() =>
      expectDisclosureButtonSpeech([], "collapsed", languagesButton),
    ).toThrow(/^Button name/);
  });

  test("[LN-N01] A different button name fails the button announcement check", () => {
    expect(() => expectCollapsed("Language, button, collapsed")).toThrow(
      /^Button name/,
    );
  });

  test("[LN-N01] Speech without a button role fails the button announcement check", () => {
    expect(() => expectCollapsed("Languages, collapsed")).toThrow(
      /^Button role/,
    );
  });

  test("[LN-N01] A menu button role fails the button announcement check", () => {
    expect(() => expectCollapsed("Languages, menu button, collapsed")).toThrow(
      /^Other button role/,
    );
  });

  test("[LN-N01] A toggle button role fails the button announcement check", () => {
    expect(() =>
      expectCollapsed("Languages, toggle button, collapsed"),
    ).toThrow(/^Other button role/);
  });

  test("[LN-N01] A pop up button role fails the button announcement check", () => {
    expect(() =>
      expectCollapsed("Languages, pop up button, collapsed"),
    ).toThrow(/^Other button role/);
  });

  test("[LN-N01] Speech without a state fails the button announcement check", () => {
    expect(() => expectCollapsed("Languages, button")).toThrow(/^Button state/);
  });

  test("[LN-N01] The opposite state fails the button announcement check", () => {
    expect(() => expectCollapsed("Languages, button, expanded")).toThrow(
      /^Button state/,
    );
  });

  test("[LN-N01] Speech with both states fails the button announcement check", () => {
    expect(() =>
      expectCollapsed("Languages, button, collapsed, expanded"),
    ).toThrow(/^Button state/);
  });

  test("[LN-N01] Speech that also names a sentinel fails the button announcement check", () => {
    expect(() =>
      expectCollapsed(
        "Before language selector, button, Languages, button, collapsed",
      ),
    ).toThrow(/^Button state/);
  });
});

/** The banner's button, as the banner suite passes it to the parsers. */
const bannerButton = {
  name: "Here’s how you know",
  otherNames: ["Before banner", "After banner"],
};

/**
 * Scenario: feed NVDA and VoiceOver phrasings for another suite's focused
 * disclosure button, the banner's, to the name, role and state parser and
 * the state change parser with that button's name and sentinels.
 * Expected: the readers' phrasings of the passed name pass, with or without
 * its apostrophe; the default Languages name and speech that names a passed
 * sentinel fail.
 */
describe(
  "announced name and state of a passed button",
  { tags: ["control"] },
  () => {
    test("[LN-N01] The NVDA phrase of a passed name passes the button announcement check", () => {
      expectDisclosureButtonSpeech(
        [
          "Official website of the United States government  region  Here’s how you know  button  collapsed",
        ],
        "collapsed",
        bannerButton,
      );
    });

    test("[LN-N01] The VoiceOver phrase of a passed name passes the button announcement check", () => {
      expectDisclosureButtonSpeech(
        ["Here’s how you know, collapsed, button"],
        "collapsed",
        bannerButton,
      );
    });

    test("[LN-N01] A passed name spoken without its apostrophe passes the button announcement check", () => {
      expectDisclosureButtonSpeech(
        ["Heres how you know, button, not expanded"],
        "collapsed",
        bannerButton,
      );
    });

    test("[LN-N01] The default name in place of a passed name fails the button announcement check", () => {
      expect(() =>
        expectDisclosureButtonSpeech(
          ["Languages, button, collapsed"],
          "collapsed",
          bannerButton,
        ),
      ).toThrow(/^Button name/);
    });

    test("[LN-N01] Speech that also names a passed sentinel fails the button announcement check", () => {
      expect(() =>
        expectDisclosureButtonSpeech(
          ["Before banner, button, Here’s how you know, button, collapsed"],
          "collapsed",
          bannerButton,
        ),
      ).toThrow(/^Button state/);
    });

    test("[LN-N02] A passed name with its new state passes the state change check", () => {
      expectDisclosureStateChangeSpeech(
        ["Here’s how you know, collapsed"],
        "collapsed",
        bannerButton,
      );
    });

    test("[LN-N02] Speech that names a passed sentinel fails the state change check", () => {
      expect(() =>
        expectDisclosureStateChangeSpeech(
          ["After banner, button, expanded"],
          "expanded",
          bannerButton,
        ),
      ).toThrow(/^Button state/);
    });
  },
);

/**
 * Scenario: feed phrases spoken after Space toggles the Languages button to
 * the state change parser.
 * Expected: speech of the new state alone, or with the button's name, passes;
 * empty speech, speech without a state, the old state or both states fail.
 */
describe("announced state change", { tags: ["control"] }, () => {
  test("[LN-N02] A state-only expanded phrase passes the state change check", () => {
    expectDisclosureStateChangeSpeech(
      ["expanded"],
      "expanded",
      languagesButton,
    );
  });

  test("[LN-N04] A named collapsed phrase passes the state change check", () => {
    expectDisclosureStateChangeSpeech(
      ["Languages, collapsed"],
      "collapsed",
      languagesButton,
    );
  });

  test("[LN-N02] Empty speech fails the state change check", () => {
    expect(() =>
      expectDisclosureStateChangeSpeech([], "expanded", languagesButton),
    ).toThrow(/^Spoken words/);
  });

  test("[LN-N02] Speech without a state fails the state change check", () => {
    expect(() =>
      expectDisclosureStateChangeSpeech(
        ["Languages, button"],
        "expanded",
        languagesButton,
      ),
    ).toThrow(/^Button state/);
  });

  test("[LN-N02] The old state fails the state change check", () => {
    expect(() =>
      expectDisclosureStateChangeSpeech(
        ["collapsed"],
        "expanded",
        languagesButton,
      ),
    ).toThrow(/^Button state/);
  });

  test("[LN-N04] Speech with both states fails the state change check", () => {
    expect(() =>
      expectDisclosureStateChangeSpeech(
        ["expanded collapsed"],
        "collapsed",
        languagesButton,
      ),
    ).toThrow(/^Button state/);
  });
});

/**
 * Scenario: feed phrases spoken when Tab reaches the first language link to
 * the link parser.
 * Expected: the English name with a link role passes, with or without the
 * native name; a missing name, a missing link role or a button role fails.
 */
describe("announced language link", { tags: ["control"] }, () => {
  test("[LN-N03] The NVDA link phrase passes the link announcement check", () => {
    expectLanguageLinkSpeech(["link  العربية (Arabic)"], "Arabic");
  });

  test("[LN-N03] The VoiceOver link phrase passes the link announcement check", () => {
    expectLanguageLinkSpeech(["العربية (Arabic), link"], "Arabic");
  });

  test("[LN-N03] Speech without the English name fails the link announcement check", () => {
    expect(() => expectLanguageLinkSpeech(["العربية, link"], "Arabic")).toThrow(
      /^Link name/,
    );
  });

  test("[LN-N03] Speech without a link role fails the link announcement check", () => {
    expect(() =>
      expectLanguageLinkSpeech(["العربية (Arabic)"], "Arabic"),
    ).toThrow(/^Link role/);
  });

  test("[LN-N03] A button role fails the link announcement check", () => {
    expect(() =>
      expectLanguageLinkSpeech(["العربية (Arabic), link, button"], "Arabic"),
    ).toThrow(/^Button role/);
  });
});
