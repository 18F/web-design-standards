import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-search/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { pressToFocus } from "#support/native/tab-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  expectButtonSpeech,
  expectFieldSpeech,
} from "#components/usa-search/speech.mjs";

// NVDA's Chromium viewport is 1280px wide and VoiceOver's Safari window too,
// so the lang-es button shows its text and the small-lang-es one only its
// icon, whose alt text names it. The Spanish stories run here because "Buscar"
// never comes from a landmark, role or region name, as "search" could.

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-search",
});

/** Where focus is. Serialized into the browser. */
const focusState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement.id || document.activeElement.tagName,
});

/**
 * Presses Tab `presses` times from the sentinel before the form and expects
 * focus on `target`, an id or, for the button, which has none, a tag name.
 * Returns the last press's speech.
 */
const tabTo = (presses, target) =>
  pressToFocus(
    reader,
    presses,
    { documentFocused: true, focused: target },
    { focused: focusState, target },
  );

async function expectFieldAnnounced(fieldId, name) {
  const speech = await tabTo(1, fieldId);
  await expectAfter(reader, speech, `${name}, edit`, () =>
    expectFieldSpeech(speech, name),
  );
}

async function expectButtonAnnounced(name) {
  const speech = await tabTo(2, "BUTTON");
  await expectAfter(reader, speech, `${name}, button`, () =>
    expectButtonSpeech(speech, name),
  );
}

/**
 * Environment prerequisites, not product coverage.
 *
 * Scenario: on a bare page without USWDS, Tab to an ordinary labelled search
 * field and on to its submit button.
 * Expected: the screen reader announces each one's name and role, so a
 * story's failure can be told apart from the reader's own phrasing.
 */
describe("plain HTML probe", { tags: ["prerequisite"] }, () => {
  /**
   * Scenario: on a bare page, Tab to a search field labelled "Probe field".
   * Expected: the screen reader speaks "Probe field" and an edit role.
   */
  test("[SR-N00] A plain search field announces its label and an edit role", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    const speech = await tabTo(1, "probe-field");
    await expectAfter(reader, speech, "Probe field, edit", () =>
      expectFieldSpeech(speech, "Probe field"),
    );
  });

  /**
   * Scenario: on a bare page, Tab past the field to a submit button whose
   * text is "Probe submit".
   * Expected: the screen reader speaks "Probe submit" and a button role.
   */
  test("[SR-N00] A plain submit button announces its name and a button role", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    const speech = await tabTo(2, "BUTTON");
    await expectAfter(reader, speech, "Probe submit, button", () =>
      expectButtonSpeech(speech, "Probe submit"),
    );
  });
});

describe("lang-es variant", () => {
  test("[SR-N01] Tab announces the field's label and an edit role", async () => {
    await open("lang-es");
    await expectFieldAnnounced("search-field-es", "Buscar");
  });

  test("[SR-N02] Tab announces the button's text as its name and a button role", async () => {
    await open("lang-es");
    await expectButtonAnnounced("Buscar");
  });
});

describe("small-lang-es variant", () => {
  test("[SR-N01] Tab announces the field's label and an edit role", async () => {
    await open("small-lang-es");
    await expectFieldAnnounced("search-field-es-small", "Buscar");
  });

  test("[SR-N02] Tab announces the icon's alt text as the button's name and a button role", async () => {
    await open("small-lang-es");
    await expectButtonAnnounced("Buscar");
  });
});
