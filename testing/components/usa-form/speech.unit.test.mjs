import { describe, expect, test } from "vitest";
import { validationErrors } from "#components/usa-form/fixture.mjs";
import {
  expectButtonSpeech,
  expectFieldSpeech,
  expectStatusSpeech,
} from "#components/usa-form/speech.mjs";

const givenNameHint = "For example, Jose, Darren, or Mai";
const savedMessage = "Address saved: 1600 Pennsylvania Ave NW, Washington, DC.";

const expectRejected = (phrases, label, options, failure) =>
  expect(() => expectFieldSpeech(phrases, label, options)).toThrow(failure);

/**
 * Controls for the field speech parser the native tests use.
 * Scenario: sign-in, name, password and invalid City speech in each
 * reader's phrasing, then empty, without the edit role, with a button role,
 * without the hint or error, and with or without each state.
 * Expected: the field speech check accepts only speech that names the
 * label, speaks an edit role and no button role, speaks the hint or error
 * asked for, and speaks each state exactly as asked, never taking a state
 * word from the label.
 */
describe("field speech", { tags: ["control"] }, () => {
  test("[FM-N01] Each reader's phrasing of the sign-in and name fields passes the field speech check", () => {
    expectFieldSpeech(
      ["Access your account  grouping", "Email address  edit  required"],
      "Email address",
      { required: true },
    );
    expectFieldSpeech(
      ["Email address, required, edit text, Access your account, group"],
      "Email address",
      { required: true },
    );
    expectFieldSpeech(
      ["Name  grouping", `First or given name  edit  ${givenNameHint}`],
      "First or given name",
      { description: givenNameHint, required: false },
    );
    expectFieldSpeech(
      [`First or given name, edit text, ${givenNameHint}`],
      "First or given name",
      { description: givenNameHint, required: false },
    );
  });

  test("[FM-N01] Empty speech fails the field speech check", () => {
    expectRejected(
      [],
      "Email address",
      {},
      /^Speech: \[\] must name the field/,
    );
  });

  test("[FM-N01] Speech without an edit role fails the field speech check", () => {
    expectRejected(
      ["Email address", "required"],
      "Email address",
      { required: true },
      "must speak an edit role",
    );
  });

  test("[FM-N01] Speech of a button role fails the field speech check", () => {
    expectRejected(
      ["Email address  edit  button"],
      "Email address",
      {},
      "must not speak a button role",
    );
  });

  test("[FM-N01] Speech without the hint fails the field speech check", () => {
    expectRejected(
      ["First or given name  edit"],
      "First or given name",
      { description: givenNameHint },
      `must speak "${givenNameHint}"`,
    );
  });

  test("[FM-N01] The field speech check accepts a required state for a required field and rejects it otherwise", () => {
    const speech = ["Password, required, secure edit text"];
    expectFieldSpeech(speech, "Password", { required: true });
    expectRejected(
      speech,
      "Password",
      { required: false },
      "must not speak the required state",
    );
    expectRejected(
      ["Password, secure edit text"],
      "Password",
      { required: true },
      "must speak the required state",
    );
  });

  test("[FM-N01] Speech whose only required word is in the label fails the field speech check", () => {
    expectRejected(
      ["Required code  edit"],
      "Required code",
      { required: true },
      "must speak the required state",
    );
  });

  test("[FM-N02] The field speech check accepts a masked state for a hidden password and rejects it for a shown one", () => {
    expectFieldSpeech(["Password  edit  protected  required"], "Password", {
      masked: true,
    });
    expectFieldSpeech(["Password, required, secure edit text"], "Password", {
      masked: true,
    });
    expectFieldSpeech(["Password  edit  required"], "Password", {
      masked: false,
    });
    expectFieldSpeech(["Password, required, edit text"], "Password", {
      masked: false,
    });
    expectRejected(
      ["Password  edit  protected"],
      "Password",
      { masked: false },
      "must not speak the masked state",
    );
    expectRejected(
      ["Password, edit text"],
      "Password",
      { masked: true },
      "must speak the masked state",
    );
  });

  test("[FM-N03] The field speech check accepts an invalid state with its error and rejects speech missing either", () => {
    const error = validationErrors.city;
    const options = { invalid: true, required: true, description: error };
    expectFieldSpeech(
      [`City  star  edit  invalid entry  required  ${error}`],
      "City *",
      options,
    );
    expectFieldSpeech(
      [`City *, invalid data, required, edit text, ${error}`],
      "City *",
      options,
    );
    expectRejected(
      [`City  star  edit  required  ${error}`],
      "City *",
      options,
      "must speak the invalid state",
    );
    expectRejected(
      ["City  star  edit  invalid entry  required"],
      "City *",
      options,
      `must speak "${error}"`,
    );
  });
});

/**
 * Controls for the button speech parser the native tests use.
 * Scenario: show password button speech in each reader's phrasing, then
 * without the name, without a button role and with an edit role.
 * Expected: the button speech check accepts only speech that names the
 * button and speaks a button role and no edit role.
 */
describe("button speech", { tags: ["control"] }, () => {
  test("[FM-N02] Each reader's phrasing of the show password button passes the button speech check", () => {
    expectButtonSpeech(
      ["Show password  button  Toggle password"],
      "Show password",
    );
    expectButtonSpeech(["Show password, button"], "Show password");
    expectButtonSpeech(["Show my typing, button"], "Show my typing");
  });

  test("[FM-N02] Speech without the button's name fails the button speech check", () => {
    expect(() =>
      expectButtonSpeech(["Toggle password, button"], "Show password"),
    ).toThrow('must name the button "Show password"');
  });

  test("[FM-N02] Speech without a button role fails the button speech check", () => {
    expect(() =>
      expectButtonSpeech(["Show password"], "Show password"),
    ).toThrow("must speak a button role");
  });

  test("[FM-N02] Speech of an edit role fails the button speech check", () => {
    expect(() =>
      expectButtonSpeech(["Show password, button, edit text"], "Show password"),
    ).toThrow("must not speak an edit role");
  });
});

/**
 * Controls for the status speech parser the native tests use.
 * Scenario: the saved address message with and without its punctuation,
 * then cut short.
 * Expected: the status speech check accepts only the whole message.
 */
describe("status speech", { tags: ["control"] }, () => {
  test("[FM-N04] Each reader's phrasing of the saved message passes the status speech check", () => {
    expectStatusSpeech([savedMessage], savedMessage);
    expectStatusSpeech(
      [
        "Continue  button",
        "Address saved 1600 Pennsylvania Ave NW Washington DC",
      ],
      savedMessage,
    );
  });

  test("[FM-N04] Speech of a partial message fails the status speech check", () => {
    expect(() =>
      expectStatusSpeech(["Address saved: 1600 Pennsylvania"], savedMessage),
    ).toThrow(`must speak "${savedMessage}"`);
  });
});
