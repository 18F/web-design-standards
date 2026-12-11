import { describe, expect, test } from "vitest";
import {
  startFixtureServer,
  validationErrors,
} from "#components/usa-form/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { pressToFocus } from "#support/native/tab-walk.mjs";
import {
  addressFields,
  before,
  city,
  fieldsOf,
  focusedStopState,
  forms,
  stop,
  stopsOf,
} from "#components/usa-form/form.mjs";
import {
  expectButtonSpeech,
  expectFieldSpeech,
  expectStatusSpeech,
} from "#components/usa-form/speech.mjs";

// NVDA's Chromium viewport is 1280px wide and VoiceOver's Safari window too.
// The Spanish stories are left out: on their lang="es" pages a reader can
// speak state words in Spanish.

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: before,
});

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/** The Continue button of the consumer examples, named as `stop` names it. */
const continueStop = stop.button("Continue");

/** Whether `field` is one the sign-in show password button controls. */
const isPassword = (field) =>
  forms["sign-in"].toggle.controls.some(({ id }) => id === field.id);

/** The type of each field in `ids`. Serialized into the browser. */
const fieldTypes = (ids) => ids.map((id) => document.getElementById(id).type);

/**
 * Tabs from where focus is to `target`, an id or a stop as `stop` names it,
 * `presses` Tabs away, and expects the page focused with focus on it after
 * the last press, through pressToFocus. Returns that press's speech.
 */
const tabTo = (presses, target, key = "Tab") =>
  pressToFocus(
    reader,
    presses,
    { documentFocused: true, stop: target },
    { key, focused: focusedStopState, target },
  );

/** Presses `key` once and expects focus on `target`, as tabTo does. */
const pressTo = (key, target) => tabTo(1, target, key);

/**
 * Tabs from the sentinel through the fields of `variant`. Each field takes
 * focus. For each field `checked` accepts, by default every one, the speech
 * names it by its label with an edit role, its hint if it has one, and a
 * required state exactly when the field is required.
 */
async function expectTabsAnnounceFields(variant, checked = () => true) {
  for (const field of fieldsOf(variant)) {
    const speech = await pressTo("Tab", field.id);
    if (!checked(field)) continue;
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${field.label}" with its role, hint and required state`,
      () =>
        expectFieldSpeech(speech, field.label, {
          description: field.hint,
          required: Boolean(field.required),
        }),
    );
  }
}

/**
 * Tabs from the sentinel to the show password button of `variant`. Each
 * password field it controls is announced masked, and the button by its
 * text with a button role. Space shows the passwords, then Shift+Tab back to
 * each field announces it unmasked.
 */
async function expectShowPasswordUnmasks(variant) {
  const { toggle } = forms[variant];
  const stops = stopsOf(variant);
  const controlled = new Map(toggle.controls.map((field) => [field.id, field]));
  for (const target of stops.slice(
    0,
    stops.indexOf(stop.button(toggle.show)),
  )) {
    const speech = await pressTo("Tab", target);
    const field = controlled.get(target);
    if (field)
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${field.label}" as masked`,
        () => expectFieldSpeech(speech, field.label, { masked: true }),
      );
  }
  const button = await pressTo("Tab", stop.button(toggle.show));
  await expectAfter(reader, button, `"${toggle.show}", button`, () =>
    expectButtonSpeech(button, toggle.show),
  );
  const ids = [...controlled.keys()];
  // NVDA can return from the key press before the button's click handler has
  // run, which left both fields masked in one hosted run.
  await reader.press("Space");
  await expect
    .poll(() => reader.evaluate(fieldTypes, ids), {
      message: "Field types after Space on the show password button",
      timeout: 5000,
    })
    .toEqual(ids.map(() => "text"));
  for (const field of [...controlled.values()].reverse()) {
    const speech = await pressTo("Shift+Tab", field.id);
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${field.label}" unmasked`,
      () => expectFieldSpeech(speech, field.label, { masked: false }),
    );
  }
}

/**
 * Environment prerequisites, not product coverage.
 *
 * Scenario: on a bare page without USWDS, Tab to an ordinary required field,
 * a password field and a button that shows it, a field marked invalid and
 * described by its error, a button that fills a status message and a submit
 * button whose form fills one.
 * Expected: the screen reader announces each name, role and state, the
 * error and both status messages, so a story's failure can be told apart
 * from the reader's own phrasing.
 */
describe("plain HTML probe", { tags: ["prerequisite"] }, () => {
  /**
   * Scenario: on a bare page, Tab to a required email field labelled "Probe
   * email".
   * Expected: the screen reader speaks "Probe email", an edit role and a
   * required state.
   */
  test("[FM-N00] A plain required field announces its label, an edit role and its required state", async () => {
    await openProbe();
    const speech = await tabTo(1, "probe-email");
    await expectAfter(reader, speech, "Probe email, edit, required", () =>
      expectFieldSpeech(speech, "Probe email", { required: true }),
    );
  });

  /**
   * Scenario: on a bare page, Tab to a password field labelled "Probe
   * secret", Tab to a button whose inline handler shows the password, press
   * Space, then Shift+Tab back to the field.
   * Expected: the screen reader speaks the field masked, the button's name
   * and a button role, then the field unmasked.
   */
  test(
    "[FM-N00] A plain password field announces a masked state until a plain button shows it",
    { tags: ["FM-VOICEOVER-PASSWORD-UNLOGGED"] },
    async () => {
      await openProbe();
      const masked = await tabTo(2, "probe-password");
      await expectAfter(reader, masked, "Probe secret, edit, masked", () =>
        expectFieldSpeech(masked, "Probe secret", { masked: true }),
      );
      const button = await pressTo("Tab", "probe-toggle");
      await expectAfter(reader, button, "Probe reveal, button", () =>
        expectButtonSpeech(button, "Probe reveal"),
      );
      await reader.press("Space");
      expect(
        await reader.evaluate(fieldTypes, ["probe-password"]),
        "Field type after Space on the probe button",
      ).toEqual(["text"]);
      const shown = await pressTo("Shift+Tab", "probe-password");
      await expectAfter(reader, shown, "Probe secret, edit, unmasked", () =>
        expectFieldSpeech(shown, "Probe secret", { masked: false }),
      );
    },
  );

  /**
   * Scenario: on a bare page, Tab to a field labelled "Probe town" with
   * aria-invalid="true" and aria-describedby naming the text "Enter the
   * probe town.".
   * Expected: the screen reader speaks "Probe town", an edit role, an
   * invalid state and the error text.
   */
  test("[FM-N00] A plain invalid field announces its label, its invalid state and its error", async () => {
    await openProbe();
    const speech = await tabTo(4, "probe-town");
    await expectAfter(reader, speech, "Probe town, edit, invalid, error", () =>
      expectFieldSpeech(speech, "Probe town", {
        invalid: true,
        description: "Enter the probe town.",
      }),
    );
  });

  /**
   * Scenario: on a bare page, Tab to a button whose inline handler puts
   * "Probe saved: Riverton." in an empty role="status" paragraph, then press
   * Enter.
   * Expected: focus stays on the button and the screen reader speaks the
   * status message.
   */
  test("[FM-N00] A plain status message is announced while focus stays on its button", async () => {
    await openProbe();
    await tabTo(5, "probe-save");
    const speech = await pressTo("Enter", "probe-save");
    await expectAfter(reader, speech, "Probe saved: Riverton.", () =>
      expectStatusSpeech(speech, "Probe saved: Riverton."),
    );
  });

  /**
   * Scenario: on a bare page, Tab to a submit button whose form's inline
   * submit handler cancels the submission and puts "Probe sent: Riverton."
   * in an empty role="status" paragraph after the form, then press Enter.
   * Expected: focus stays on the button and the screen reader speaks the
   * status message, as the consumer validation example expects of Continue.
   */
  test("[FM-N00] A plain status message filled on submit is announced while focus stays on its submit button", async () => {
    await openProbe();
    await tabTo(6, "probe-send");
    const speech = await pressTo("Enter", "probe-send");
    expect(
      await reader.evaluate(
        () => document.getElementById("probe-receipt").textContent,
      ),
      "Status message after Enter",
    ).toBe("Probe sent: Riverton.");
    await expectAfter(reader, speech, "Probe sent: Riverton.", () =>
      expectStatusSpeech(speech, "Probe sent: Riverton."),
    );
  });
});

describe("name variant", () => {
  test("[FM-N01] Tab to each field announces its label, an edit role and its hint", async () => {
    await open("name");
    await expectTabsAnnounceFields("name");
  });
});

describe("reset password variant", () => {
  /**
   * Scenario: Tab from the sentinel through the reset password form to Show
   * password, press Space, then Shift+Tab back through both fields.
   * Expected: each password field is announced masked, the button by its
   * text with a button role, then each field without a masked state.
   */
  test(
    "[FM-N02] Showing the passwords changes both fields' announcement from masked to plain text",
    { tags: ["FM-VOICEOVER-PASSWORD-UNLOGGED"] },
    async () => {
      await open("reset-password");
      await expectShowPasswordUnmasks("reset-password");
    },
  );
});

describe("sign in variant", () => {
  test("[FM-N01] Tab to the email field announces its label, an edit role and its required state", async () => {
    await open("sign-in");
    await expectTabsAnnounceFields("sign-in", (field) => !isPassword(field));
  });

  /**
   * Scenario: Tab from the sentinel through the sign-in email field to the
   * password field.
   * Expected: the password field is announced by its label "Password" with
   * an edit role and a required state.
   */
  test(
    "[FM-N01] Tab to the password field announces its label, an edit role and its required state",
    { tags: ["FM-VOICEOVER-PASSWORD-UNLOGGED"] },
    async () => {
      await open("sign-in");
      await expectTabsAnnounceFields("sign-in", isPassword);
    },
  );

  /**
   * Scenario: Tab from the sentinel through the sign-in form to Show
   * password, press Space, then Shift+Tab back to the password field.
   * Expected: the field is announced masked, the button by its text with a
   * button role, then the field without a masked state.
   */
  test(
    "[FM-N02] Showing the password changes the field's announcement from masked to plain text",
    { tags: ["FM-VOICEOVER-PASSWORD-UNLOGGED"] },
    async () => {
      await open("sign-in");
      await expectShowPasswordUnmasks("sign-in");
    },
  );
});

describe("consumer validation example", () => {
  test("[FM-N03] A failed submit moves focus to City and announces its label, invalid state and error", async () => {
    await open("validation");
    await tabTo(addressFields.length + 1, continueStop);
    const speech = await pressTo("Enter", city.id);
    await expectAfter(
      reader,
      speech,
      `the reader to announce "${city.label}" as invalid with its error`,
      () =>
        expectFieldSpeech(speech, city.label, {
          invalid: true,
          required: true,
          description: validationErrors.city,
        }),
    );
  });

  /**
   * The status is written in the same submit handler that leaves focus on
   * Continue, and VoiceOver announced it in one hosted run of four
   * (`FM-VOICEOVER-STATUS-UNSPOKEN`).
   * Scenario: fill the mailing address by script, Tab from the sentinel to
   * Continue and press Enter.
   * Expected: focus stays on Continue, the status paragraph reads "Address
   * saved: 1600 Pennsylvania Ave NW, Washington, DC." and the screen reader
   * announces it.
   */
  test(
    "[FM-N04] Saving the address announces the saved message while focus stays on Continue",
    { tags: ["FM-VOICEOVER-STATUS-UNSPOKEN"] },
    async () => {
      await open("validation");
      await reader.evaluate((fields) => {
        for (const { id, keys } of fields)
          document.getElementById(id).value = keys;
      }, addressFields);
      await tabTo(addressFields.length + 1, continueStop);
      const speech = await pressTo("Enter", continueStop);
      const message =
        "Address saved: 1600 Pennsylvania Ave NW, Washington, DC.";
      expect(
        await reader.evaluate(
          () => document.getElementById("address-receipt").textContent,
        ),
        "Status message after Enter",
      ).toBe(message);
      await expectAfter(reader, speech, message, () =>
        expectStatusSpeech(speech, message),
      );
    },
  );
});
