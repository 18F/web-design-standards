import { describe, expect, test } from "vitest";
import {
  ariaDisabledLabel,
  disabledLabel,
  expectControlSpeech,
  speechNaming,
} from "#components/usa-button/speech.mjs";

const expectDefaultButton = (phrase) =>
  expectControlSpeech([phrase], "Default", "button");
const expectDefaultLink = (phrase) =>
  expectControlSpeech([phrase], "Default", "link");

/**
 * One NVDA browse line captured on CI: every inline button, each spoken as
 * role, state, then name.
 */
const nvdaButtonLine = `button, Default, button, Hover, button, Active, button, Focus, button, unavailable, ${disabledLabel}, button, unavailable, ${ariaDisabledLabel}, button, Unstyled button`;

/**
 * Negative controls for the speech parser the native button checks rely on.
 * Scenario: phrase logs for the Default button with and without its label,
 * its button role and an unavailable state.
 * Expected: only the Default label spoken with a button role and no
 * unavailable state passes, never one borrowed from another button.
 */
describe("announced button name and role", { tags: ["control"] }, () => {
  test("[BT-N01] The Default button phrase passes the button speech check", () => {
    expectDefaultButton("Default, button");
  });

  test("[BT-N01] A role spoken before the name passes the button speech check", () => {
    expectDefaultButton("button Default");
  });

  test("[BT-N01] Empty speech fails the button speech check", () => {
    expect(() => expectControlSpeech([], "Default", "button")).toThrow();
  });

  test("[BT-N01] Speech without the label fails the button speech check", () => {
    expect(() => expectDefaultButton("Hover, button")).toThrow();
  });

  test("[BT-N01] Speech without a button role fails the button speech check", () => {
    expect(() => expectDefaultButton("Default")).toThrow();
  });

  test("[BT-N01] A link role for a button fails the button speech check", () => {
    expect(() => expectDefaultButton("Default, link")).toThrow();
  });

  test("[BT-N01] Speech that crosses into another button fails the button speech check", () => {
    expect(() =>
      expectDefaultButton("Default, button; Hover, button"),
    ).toThrow();
  });

  test("[BT-N01] A role taken from the Unstyled button label fails the button speech check", () => {
    expect(() =>
      expectControlSpeech(["Unstyled button"], "Unstyled button", "button"),
    ).toThrow();
  });

  test("[BT-N01] Unavailable speech for an enabled button fails the button speech check", () => {
    expect(() => expectDefaultButton("Default, button, dimmed")).toThrow();
  });
});

/**
 * Scenario: phrase logs for the Default link, alone and on a browse line with
 * the links after it.
 * Expected: only the Default label spoken with its own link role passes, and
 * a button role or a role taken from the next link fails.
 */
describe("announced link name and role", { tags: ["control"] }, () => {
  test("[BT-N02] The Default link phrase passes the link speech check", () => {
    expectDefaultLink("link, Default");
  });

  test("[BT-N02] A button role for a link fails the link speech check", () => {
    expect(() => expectDefaultLink("Default, button")).toThrow();
  });

  test("[BT-N02] A link also called a button fails the link speech check", () => {
    expect(() => expectDefaultLink("Default, link, button")).toThrow();
  });

  test("[BT-N02] The first link on a browse line passes the link speech check", () => {
    expectDefaultLink("link, Default, link, Hover, link, Unstyled button");
  });

  test("[BT-N02] A role taken from the next link on a browse line fails the link speech check", () => {
    expect(() => expectDefaultLink("Default, link, Hover")).toThrow();
  });
});

/**
 * Scenario: phrase logs for disabled and aria-disabled buttons, alone, on an
 * NVDA line of buttons and split across browse lines.
 * Expected: a disabled button passes only when its own unavailable state is
 * spoken, an enabled button is never marked unavailable by a neighbor, and
 * browse naming joins only a role line directly before the name.
 */
describe("announced unavailable state", { tags: ["control"] }, () => {
  test("[BT-N03] A dimmed aria-disabled button passes the unavailable speech check", () => {
    expectControlSpeech(
      [`${ariaDisabledLabel}, dimmed, button`],
      ariaDisabledLabel,
      "button",
      { disabled: true },
    );
  });

  test("[BT-N03] An aria-disabled button without unavailable speech fails the unavailable speech check", () => {
    expect(() =>
      expectControlSpeech(
        [`${ariaDisabledLabel}, button`],
        ariaDisabledLabel,
        "button",
        { disabled: true },
      ),
    ).toThrow();
  });

  test("[BT-N04] An unavailable disabled button passes the unavailable speech check", () => {
    expectControlSpeech(
      [`button, unavailable, ${disabledLabel}`],
      disabledLabel,
      "button",
      { disabled: true },
    );
  });

  test("[BT-N04] A disabled button read on a line of buttons passes the unavailable speech check", () => {
    expectControlSpeech([nvdaButtonLine], disabledLabel, "button", {
      disabled: true,
    });
  });

  test("[BT-N04] An enabled button beside unavailable ones on a line passes the unavailable speech check", () => {
    expectControlSpeech([nvdaButtonLine], "Focus", "button");
  });

  test("[BT-N04] A neighbor's unavailable state on a line of buttons fails the unavailable speech check", () => {
    expect(() =>
      expectControlSpeech(
        [`button, unavailable, ${ariaDisabledLabel}, button, ${disabledLabel}`],
        disabledLabel,
        "button",
        { disabled: true },
      ),
    ).toThrow();
  });

  test("[BT-N04] A role line before the name line passes the browse naming check", () => {
    expect(
      speechNaming(
        [["Default, button"], ["button unavailable"], [disabledLabel]],
        disabledLabel,
      ),
    ).toEqual(["button unavailable", disabledLabel]);
  });

  test("[BT-N04] The role of the previous button fails the browse naming check", () => {
    expect(
      speechNaming([["Focus, button"], [disabledLabel]], disabledLabel),
    ).toEqual([disabledLabel]);
  });

  test("[BT-N04] A line that is not a role fails the browse naming check", () => {
    expect(
      speechNaming([["Heading level 1"], [disabledLabel]], disabledLabel),
    ).toEqual([disabledLabel]);
  });

  test("[BT-N04] Browse speech that never speaks the label fails the browse naming check", () => {
    expect(speechNaming([["Default, button"]], disabledLabel)).toBeUndefined();
  });
});

const imageRole = /\b(?:image|graphic)\b/;
const expectSearchButton = (phrase) =>
  expectControlSpeech([phrase], "Image search", "button", {
    otherNames: ["Menu"],
    unspoken: { image: imageRole },
  });

/**
 * Controls for the options the icon suite's native control and image checks
 * pass to these parsers.
 * Scenario: speech for a control outside the button demo, checked against
 * its own suite's control names and an image role it must not speak, and
 * browse walks checked with an image role as the role-only line.
 * Expected: the speech check rejects another listed name and the image role,
 * read only once the label is removed, and browse naming joins only a line
 * that matches the given role-only pattern.
 */
describe("parser options for other suites", { tags: ["control"] }, () => {
  test("[BT-N01] A control named apart from its suite's other controls passes the button speech check", () => {
    expectSearchButton("Image search, button");
  });

  test("[BT-N01] Speech that names another of its suite's controls fails the button speech check", () => {
    expect(() => expectSearchButton("Image search, button, Menu")).toThrow(
      /Other controls named/,
    );
  });

  test("[BT-N01] An image role beside the label fails the button speech check", () => {
    expect(() => expectSearchButton("Image search, button, graphic")).toThrow(
      /The speech must announce no image/,
    );
  });

  test("[BT-N04] An image role line before the name passes the browse naming check", () => {
    expect(
      speechNaming([["Heading level 1"], ["image"], ["Phone"]], "Phone", {
        roleOnly: /^image$/,
      }),
    ).toEqual(["image", "Phone"]);
  });

  test("[BT-N04] A button role line under an image role-only pattern fails the browse naming check", () => {
    expect(
      speechNaming([["button"], ["Phone"]], "Phone", { roleOnly: /^image$/ }),
    ).toEqual(["Phone"]);
  });
});
