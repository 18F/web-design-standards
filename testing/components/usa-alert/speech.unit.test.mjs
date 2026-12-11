import { describe, expect, test } from "vitest";
import { formAlerts } from "#components/usa-alert/fixture.mjs";
import {
  announcesMessage,
  awaitsInteraction,
  readsInOrder,
  spokenHeadingLevels,
  spokenLinkRole,
} from "#components/usa-alert/speech.mjs";
import { speechThroughText } from "#support/native/speech.mjs";

const storyText = "Lorem ipsum dolor sit amet";

/**
 * Negative controls for the native speech parsers. Each test names the first
 * native check that relies on the parser behavior it pins down.
 *
 * Scenario: phrase logs that speak the error story's heading with and
 * without a heading level, with another heading's level, or a level from a
 * heading the reader did not name.
 * Expected: only a level spoken with the heading's own name passes.
 */
describe("heading level", { tags: ["control"] }, () => {
  test("[AL-N01] Each NVDA and VoiceOver level 4 heading passes the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["alert", "heading level 4, Error status"],
        "Error status",
      ),
    ).toEqual([4]);
    expect(
      spokenHeadingLevels(["Error status, heading level 4"], "Error status"),
    ).toEqual([4]);
  });

  test("[AL-N01] A heading read without a level fails the heading level check", () => {
    expect(spokenHeadingLevels(["Error status"], "Error status")).toEqual([]);
  });

  test("[AL-N01] A level spoken without the heading's name fails the heading level check", () => {
    expect(spokenHeadingLevels(["heading level 4"], "Error status")).toEqual(
      [],
    );
  });

  test("[AL-N01] A level spoken with another heading's name fails the heading level check", () => {
    expect(
      spokenHeadingLevels(
        ["Alert test, heading level 1", "Error status"],
        "Error status",
      ),
    ).toEqual([]);
  });

  test("[AL-N01] A level 2 heading fails the heading level check", () => {
    expect(
      spokenHeadingLevels(["Error status, heading level 2"], "Error status"),
    ).toEqual([2]);
  });
});

/**
 * Scenario: cursor steps that reach the story text, read it before the
 * heading, or never reach it.
 * Expected: the speech ends at the first step that reads the text, and the
 * order check passes only when the heading comes first.
 */
describe("reading order", { tags: ["control"] }, () => {
  test("[AL-N01] A heading read before the text passes the reading order check", () => {
    const reading = speechThroughText(
      [
        ["alert"],
        ["heading level 4, Error status"],
        [`${storyText}, consectetur adipiscing, link`],
        ["Error status"],
      ],
      storyText,
    );
    expect(reading).toMatchObject({ reached: true });
    expect(reading.phrases).toHaveLength(3);
    expect(readsInOrder(reading.phrases, ["Error status", storyText])).toBe(
      true,
    );
  });

  test("[AL-N01] A heading read after the text fails the reading order check", () => {
    const reading = speechThroughText(
      [[storyText], ["Error status, heading level 4"]],
      storyText,
    );
    expect(reading.phrases).toEqual([storyText]);
    expect(readsInOrder(reading.phrases, ["Error status", storyText])).toBe(
      false,
    );
  });

  test("[AL-N01] Speech that never reads the text fails the reading order check", () => {
    expect(
      speechThroughText([["Error status, heading level 4"], []], storyText),
    ).toMatchObject({ reached: false, step: [] });
  });
});

/**
 * Scenario: last cursor steps on a VoiceOver alert group, the heading or
 * text inside it, the fixture or probe text, or empty speech.
 * Expected: only an alert reached before its heading and text needs
 * interaction.
 */
describe("alert group interaction", { tags: ["control"] }, () => {
  const inside = ["Error status", storyText];

  test("[AL-N01] A VoiceOver alert group read without its content passes the group interaction check", () => {
    expect(awaitsInteraction([["alert"]], inside)).toBe(true);
    expect(
      awaitsInteraction([["Before alerts, button"], ["alert, group"]], inside),
    ).toBe(true);
  });

  test("[AL-N01] Read content, fixture text or empty speech fails the group interaction check", () => {
    expect(
      awaitsInteraction([["alert", "Error status, heading level 4"]], inside),
    ).toBe(false);
    expect(awaitsInteraction([["Alert test, heading level 1"]], inside)).toBe(
      false,
    );
    expect(awaitsInteraction([["Show probe alert, button"]], inside)).toBe(
      false,
    );
    expect(
      awaitsInteraction([["Show probe heading alert, button"]], inside),
    ).toBe(false);
    expect(awaitsInteraction([[]], inside)).toBe(false);
  });
});

/**
 * Scenario: phrase logs that speak the alert's link label with and without
 * the link role, or with another link's name.
 * Expected: the role passes only when spoken apart from the label and no
 * other link is named.
 */
describe("link role", { tags: ["control"] }, () => {
  test("[AL-N02] Each NVDA and VoiceOver link announcement passes the link role check", () => {
    expect(
      spokenLinkRole(
        ["link, consectetur adipiscing"],
        "consectetur adipiscing",
      ),
    ).toEqual(["link"]);
    expect(
      spokenLinkRole(
        ["consectetur adipiscing, link"],
        "consectetur adipiscing",
      ),
    ).toEqual(["link"]);
  });

  test("[AL-N02] The word link in a label alone fails the link role check", () => {
    expect(spokenLinkRole(["probe link"], "probe link")).toEqual([]);
  });

  test("[AL-N02] A link role spoken with another link's name fails the link role check", () => {
    expect(
      spokenLinkRole(
        ["consectetur adipiscing", "probe link, link"],
        "consectetur adipiscing",
      ),
    ).toEqual([]);
  });
});

/**
 * Scenario: phrase logs after a submit that speak the error alert's heading
 * and text, only one of them, or the text with words missing, and NVDA's
 * speech in the first hosted run.
 * Expected: only speech of both, each as whole words, passes.
 */
describe("message announcement", { tags: ["control"] }, () => {
  test("[AL-N03] Speech of the heading and text, together or apart, passes the message announcement check", () => {
    const { title, text } = formAlerts.error;
    expect(announcesMessage([`${title} ${text}`], formAlerts.error)).toBe(true);
    expect(
      announcesMessage(["Submit, button", title, text], formAlerts.error),
    ).toBe(true);
  });

  test("[AL-N03] The heading alone fails the message announcement check", () => {
    expect(
      announcesMessage(
        ["Submit, button", formAlerts.error.title],
        formAlerts.error,
      ),
    ).toBe(false);
  });

  test("[AL-N03] The text without the heading fails the message announcement check", () => {
    expect(announcesMessage([formAlerts.error.text], formAlerts.error)).toBe(
      false,
    );
  });

  test("[AL-N03] NVDA's hosted speech, the text without the heading, fails the message announcement check", () => {
    expect(
      announcesMessage(
        [
          "alert, Full name is missing. Enter your full name, then select Submit again.",
        ],
        formAlerts.error,
      ),
    ).toBe(false);
  });

  test("[AL-N04] A cut-off success text fails the message announcement check", () => {
    expect(
      announcesMessage(
        ["Information saved", "Your full name was"],
        formAlerts.success,
      ),
    ).toBe(false);
  });
});
