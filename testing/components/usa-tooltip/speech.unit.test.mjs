import { describe, expect, test } from "vitest";
import { expectTriggerSpeech } from "#components/usa-tooltip/speech.mjs";

const showOnTop = {
  label: "Show on top",
  role: "button",
  tooltip: "Top",
  otherLabels: ["Show on right", "Show on left", "Show on bottom"],
};
const facebook = {
  label: "Facebook",
  role: "link",
  tooltip: "Top",
  otherLabels: ["Twitter", "YouTube", "Instagram", "RSS Feed"],
};

/**
 * Negative controls for the speech parser the native button trigger check
 * relies on.
 * Scenario: phrase logs for the Show on top button with and without its
 * label, its button role and its tooltip text.
 * Expected: only the label spoken with a button role and the tooltip text
 * passes, and the tooltip text is never taken from inside the label.
 */
describe("announced button trigger", { tags: ["control"] }, () => {
  test("[TT-N01] The Show on top phrase passes the trigger speech check", () => {
    expectTriggerSpeech(["Show on top, button, Top"], showOnTop);
  });

  test("[TT-N01] A tooltip spoken as a separate phrase passes the trigger speech check", () => {
    expectTriggerSpeech(["button, Show on top", "Top"], showOnTop);
  });

  test("[TT-N01] Empty speech fails the trigger speech check", () => {
    expect(() => expectTriggerSpeech([], showOnTop)).toThrow(
      /Nothing was spoken/,
    );
  });

  test("[TT-N01] Speech without the label fails the trigger speech check", () => {
    expect(() => expectTriggerSpeech(["button, Top"], showOnTop)).toThrow(
      /The label must be spoken/,
    );
  });

  test("[TT-N01] Speech without a button role fails the trigger speech check", () => {
    expect(() => expectTriggerSpeech(["Show on top, Top"], showOnTop)).toThrow(
      /The button role must be spoken/,
    );
  });

  test("[TT-N01] A link role for a button fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["Show on top, link, Top"], showOnTop),
    ).toThrow(/The button role must be spoken/);
  });

  test("[TT-N01] A button also called a link fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["Show on top, button, link, Top"], showOnTop),
    ).toThrow(/No link role may be spoken/);
  });

  test("[TT-N01] Speech without the tooltip text fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["Show on top, button"], showOnTop),
    ).toThrow(/The tooltip text must be spoken/);
  });

  test("[TT-N01] Speech that crosses into another trigger fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(
        ["Show on top, button, Top", "Show on right, button"],
        showOnTop,
      ),
    ).toThrow(/No other trigger may be spoken/);
  });
});

/**
 * Scenario: phrase logs for the Facebook image link with and without its
 * link role and its tooltip text.
 * Expected: only the alt text spoken with a link role and the tooltip text
 * passes.
 */
describe("announced link trigger", { tags: ["control"] }, () => {
  test("[TT-N02] The Facebook phrase passes the trigger speech check", () => {
    expectTriggerSpeech(["link, Facebook, Top"], facebook);
  });

  test("[TT-N02] A button role for a link fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["Facebook, button, Top"], facebook),
    ).toThrow(/The link role must be spoken/);
  });

  test("[TT-N02] A link also called a button fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["Facebook, link, button, Top"], facebook),
    ).toThrow(/No button role may be spoken/);
  });

  test("[TT-N02] Speech without the tooltip text fails the trigger speech check", () => {
    expect(() => expectTriggerSpeech(["link, Facebook"], facebook)).toThrow(
      /The tooltip text must be spoken/,
    );
  });

  test("[TT-N02] A tooltip taken from the next link fails the trigger speech check", () => {
    expect(() =>
      expectTriggerSpeech(["link, Facebook, link, Twitter, Top"], facebook),
    ).toThrow(/No other trigger may be spoken/);
  });
});
