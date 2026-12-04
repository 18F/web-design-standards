import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";
import { shipped } from "#components/usa-modal/dialog.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  awaitsGroupInteraction,
  normalize,
  phrase,
} from "#support/native/speech.mjs";

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, {
  sentinelId: "before-modal",
});

const closeName = "Close this window";

function phraseAt(reading, expected) {
  return ` ${normalize(reading)} `.indexOf(` ${normalize(expected)} `);
}

/** One command's speech names the control and calls it a button. */
async function expectNamedButton(speech, name) {
  await expectAfter(
    reader,
    speech,
    `the reader to name "${name}" as a button`,
    () => {
      const spoken = normalize(speech.join(" "));
      expect(spoken).toMatch(phrase(name));
      expect(spoken).toMatch(/\bbutton\b/);
    },
  );
}

const dialogState = () => {
  const dialog = document.querySelector(".usa-modal-wrapper");
  const active = document.activeElement;
  return {
    documentFocused: document.hasFocus(),
    open: dialog.classList.contains("is-visible"),
    role: dialog.getAttribute("role"),
    modal: dialog.getAttribute("aria-modal"),
    focusInside: dialog.contains(active),
    openerFocused: active.matches("[data-open-modal]"),
    focusedText: (active.getAttribute("aria-label") || active.textContent)
      .replace(/\s+/g, " ")
      .trim(),
  };
};

/**
 * Records trusted clicks on `selector`, or on the focused element when it is
 * empty, without handling or cancelling them.
 */
async function trackClicks(selector = "") {
  await reader.evaluate((target) => {
    window.modalClicks = [];
    (target
      ? document.querySelector(target)
      : document.activeElement
    ).addEventListener(
      "click",
      (event) => window.modalClicks.push({ trusted: event.isTrusted }),
      { capture: true },
    );
  }, selector);
}

async function expectOneTrustedClick() {
  expect(await reader.evaluate(() => window.modalClicks)).toEqual([
    { trusted: true },
  ]);
}

/**
 * Tabs from the sentinel to the opener, which must have focus, control the
 * dialog and be announced as a named button, then activates it with Enter.
 * Focus is checked first so a Tab that skips the opener fails as a focus
 * failure. Returns the speech of the Enter command.
 */
async function openFromReader(name) {
  const { opener, id } = shipped[name] ?? shipped.default;
  await openVariant(name);
  const tab = await reader.press("Tab");
  await expectAfter(reader, tab, `focus on the opener "${opener}"`, async () =>
    expect(
      await reader.evaluate(() => ({
        openerFocused: document.activeElement.matches("[data-open-modal]"),
        controls: document.activeElement.getAttribute("aria-controls"),
      })),
    ).toEqual({ openerFocused: true, controls: `example-modal-${id}` }),
  );
  await expectNamedButton(tab, opener);
  await trackClicks("[data-open-modal]");
  const speech = await reader.press("Enter");
  await expectOneTrustedClick();
  expect(await reader.evaluate(dialogState)).toMatchObject({
    documentFocused: true,
    open: true,
    role: "dialog",
    modal: "true",
    focusInside: true,
  });
  return speech;
}

/**
 * Opening announces the dialog role and its heading as the name in the
 * speech of the Enter command.
 */
async function expectOpenAnnounced(variant) {
  const { heading, actions } = shipped[variant];
  const speech = await openFromReader(variant);
  expect((await reader.evaluate(dialogState)).focusedText).toBe(actions[0]);
  await expectAfter(
    reader,
    speech,
    "the reader to announce the dialog role and heading",
    () => {
      const spoken = normalize(speech.join(" "));
      expect(spoken).toMatch(/\bdialog\b/);
      expect(spoken).toMatch(phrase(heading));
    },
  );
}

/**
 * Opening announces the dialog's description in the speech of the Enter
 * command.
 */
async function expectDescriptionAnnounced(variant) {
  const { description } = shipped[variant];
  const speech = await openFromReader(variant);
  await expectAfter(
    reader,
    speech,
    "the reader to announce the dialog description",
    () => expect(normalize(speech.join(" "))).toMatch(phrase(description)),
  );
}

/**
 * Presses `key` and expects focus, still inside the open dialog, on the
 * control named `name`, and the command's speech to announce it as a button.
 */
async function expectKeyReaches(key, name) {
  const speech = await reader.press(key);
  await expectAfter(
    reader,
    speech,
    `focus inside the open dialog on "${name}"`,
    async () =>
      expect(await reader.evaluate(dialogState)).toMatchObject({
        documentFocused: true,
        open: true,
        focusInside: true,
        focusedText: name,
      }),
  );
  await expectNamedButton(speech, name);
}

/**
 * Enter on the focused dialog control closes the dialog and returns focus,
 * and the speech of that command, to the opener.
 */
async function expectCloseReturnsToOpener(variant) {
  await trackClicks();
  const speech = await reader.press("Enter");
  await expectOneTrustedClick();
  await expectAfter(
    reader,
    speech,
    "the dialog to close and focus to return to the opener",
    async () =>
      expect(await reader.evaluate(dialogState)).toMatchObject({
        documentFocused: true,
        open: false,
        openerFocused: true,
      }),
  );
  await expectNamedButton(speech, shipped[variant].opener);
}

describe("plain HTML probe", () => {
  /**
   * Environment prerequisite, not product coverage. It relies on the Guidepup
   * press API and the native Tab and Enter keys.
   * Scenario: Tab from the sentinel to a plain anchor with button role, the
   * element kind of the modal opener, and press Enter.
   * Expected: Tab reaches the anchor (Safari keyboard navigation reaches
   * links), speech names it as a button and Enter delivers a trusted click.
   */
  test(
    "[MD-N00] Reader Tab reaches a plain button-role anchor, names it and Enter clicks it",
    { tags: ["prerequisite"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite`);
      const tab = await reader.press("Tab");
      await expectAfter(reader, tab, "focus on #probe-link", async () =>
        expect(
          await reader.evaluate(() => ({
            focused: document.activeElement.id,
            documentFocused: document.hasFocus(),
          })),
        ).toEqual({ focused: "probe-link", documentFocused: true }),
      );
      await expectNamedButton(tab, "Open plain anchor");
      await trackClicks("#probe-link");
      await reader.press("Enter");
      await expectOneTrustedClick();
    },
  );
});

describe("default variant", () => {
  /**
   * Scenario: Tab to the opener and press Enter under the reader.
   * Expected: the opener is announced as a named button, and opening
   * announces the dialog role and its heading.
   * Sources:
   * https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
   * https://designsystem.digital.gov/components/modal/accessibility-tests/
   */
  test("[MD-N01] The opener is announced as a button and opening announces the dialog role and heading", async () => {
    await expectOpenAnnounced("default");
  });

  /**
   * Scenario: Tab to the opener and press Enter under the reader.
   * Expected: opening announces the dialog's aria-describedby warning.
   * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
   */
  test(
    "[MD-N01] Opening announces the dialog description",
    { tags: ["MD-VOICEOVER-DIALOG-DESCRIPTION"] },
    async () => {
      await expectDescriptionAnnounced("default");
    },
  );

  /**
   * Scenario: the default dialog with its heading chosen as the initial focus
   * through the documented data-focus attribute, so reading starts at the
   * heading. The driver has no heading command, and the shipped initial focus
   * is the first action, after the warning.
   * Expected: reading forward speaks the whole warning before the first
   * action, and the dialog stays open throughout.
   */
  test("[MD-N02] Reading forward from the heading reaches the warning before the first action", async () => {
    const { heading, description, actions } = shipped.default;
    const opening = await openFromReader("heading-focus");
    expect((await reader.evaluate(dialogState)).focusedText).toBe(heading);
    await expectAfter(
      reader,
      opening,
      `the reader to speak the heading "${heading}"`,
      () => expect(normalize(opening.join(" "))).toMatch(phrase(heading)),
    );
    const commands = [];
    let reading = "";
    for (let step = 0; step < 8; step += 1) {
      let speech = await reader.next();
      // VoiceOver can leave its cursor on the dialog group when focus moves
      // into the dialog, and reading forward then repeats the group ("web
      // dialog") instead of entering it. One interact enters the group, as
      // the list and navigation walks do; it is not a retry of a check.
      if (awaitsGroupInteraction([speech], { labels: [], roles: ["dialog"] })) {
        commands.push(speech);
        speech = await reader.interact();
      }
      commands.push(speech);
      expect(
        await reader.evaluate(dialogState),
        JSON.stringify(commands),
      ).toMatchObject({ documentFocused: true, open: true });
      reading += ` ${normalize(speech.join(" "))}`;
      if (phraseAt(reading, actions[0]) > -1) break;
    }
    // phraseAt indexes this padded form of the reading.
    const spoken = ` ${normalize(reading)} `;
    const beforeAction = spoken.slice(0, phraseAt(reading, actions[0]));
    await expectAfter(
      reader,
      commands.at(-1),
      `reading forward to speak the warning before "${actions[0]}"`,
      () => {
        expect(spoken, JSON.stringify(commands)).toMatch(phrase(actions[0]));
        expect(beforeAction, JSON.stringify(commands)).toMatch(
          phrase(description),
        );
      },
    );
    await expectNamedButton(commands.at(-1), actions[0]);
  });

  /**
   * Scenario: from the first action, press Tab three times under the reader.
   * Expected: focus moves to the second action, the close button, then wraps
   * to the first action. Every stop is inside the dialog and announced.
   * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
   */
  test(
    "[MD-N03] Tab under the reader cycles through the dialog controls and announces each",
    { tags: ["MD-FOCUS-TRAP-OPTION-TAB"] },
    async () => {
      const { actions } = shipped.default;
      await openFromReader("default");
      expect((await reader.evaluate(dialogState)).focusedText).toBe(actions[0]);
      await expectKeyReaches("Tab", actions[1]);
      await expectKeyReaches("Tab", closeName);
      await expectKeyReaches("Tab", actions[0]);
    },
  );

  /**
   * Scenario: Shift+Tab from the first action to the close button, then
   * press Enter under the reader.
   * Expected: the dialog closes, focus returns to the opener and the Enter
   * speech announces the opener as a button.
   * Source: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
   */
  test(
    "[MD-N04] Activating the close button returns focus and speech to the opener",
    { tags: ["MD-FOCUS-TRAP-OPTION-TAB"] },
    async () => {
      await openFromReader("default");
      await expectKeyReaches("Shift+Tab", closeName);
      await expectCloseReturnsToOpener("default");
    },
  );
});

describe("forced-action variant", () => {
  /**
   * Scenario: Tab to the forced-action opener and press Enter under the
   * reader.
   * Expected: the opener is announced as a named button, and opening
   * announces the dialog role and its heading.
   */
  test("[MD-N01] The opener is announced as a button and opening announces the dialog role and heading", async () => {
    await expectOpenAnnounced("forced-action");
  });

  /**
   * Scenario: Tab to the forced-action opener and press Enter under the
   * reader.
   * Expected: opening announces the dialog's aria-describedby warning.
   */
  test(
    "[MD-N01] Opening announces the dialog description",
    { tags: ["MD-VOICEOVER-DIALOG-DESCRIPTION"] },
    async () => {
      await expectDescriptionAnnounced("forced-action");
    },
  );

  /**
   * Scenario: press Enter on the initially focused Yes, stay signed in.
   * Expected: the dialog closes, focus returns to the opener and the Enter
   * speech announces the opener as a button.
   */
  test("[MD-N04] Choosing Yes, stay signed in returns focus and speech to the opener", async () => {
    await openFromReader("forced-action");
    expect((await reader.evaluate(dialogState)).focusedText).toBe(
      shipped["forced-action"].actions[0],
    );
    await expectCloseReturnsToOpener("forced-action");
  });
});
