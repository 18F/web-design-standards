import { describe, expect, test } from "vitest";
import { checkoutErrorText } from "#components/usa-input-prefix-suffix/fixture.mjs";
import { card, weight } from "#components/usa-input-prefix-suffix/fields.mjs";
import {
  expectFieldSpeech,
  expectNoAffixSpeech,
} from "#components/usa-input-prefix-suffix/speech.mjs";

const expectRejected = (phrases, field, options, failure) =>
  expect(() => expectFieldSpeech(phrases, field, options)).toThrow(failure);

/**
 * Controls for the field speech parser the native tests use.
 * Scenario: card number and weight field speech in each reader's phrasing,
 * then empty, without an edit role, with the prefix icon's role or the
 * suffix's unit, with the value repeated, with and without an unavailable
 * state and with and without the error.
 * Expected: the field speech check accepts only speech that names the label
 * and an edit role, speaks nothing of the affix, speaks a given value once
 * and speaks unavailable only for an unavailable field.
 */
describe("field speech", { tags: ["control"] }, () => {
  test("[PS-N01] Each reader's phrasing of the field passes the field speech check", () => {
    expectFieldSpeech([card.label, "edit"], card);
    expectFieldSpeech([`${card.label}, edit text`], card);
    expectFieldSpeech([`${weight.label}, text field`], weight);
  });

  test("[PS-N01] Empty speech fails the field speech check", () => {
    expectRejected([], card, {}, /^Speech: \[\] must name the field/);
  });

  test("[PS-N01] Speech without an edit role fails the field speech check", () => {
    expectRejected([weight.label], weight, {}, "must speak an edit role");
  });

  test("[PS-N01] Speech of the prefix icon's role fails the field speech check", () => {
    expectRejected(
      [card.label, "graphic", "edit"],
      card,
      {},
      "must not speak the prefix icon",
    );
    expectRejected(
      [`image, ${card.label}, edit text`],
      card,
      {},
      "must not speak the prefix icon",
    );
  });

  test("[PS-N01] Speech of the suffix's unit fails the field speech check", () => {
    expectRejected(
      [weight.label, "edit", "lbs."],
      weight,
      {},
      "must not speak the suffix",
    );
  });

  test("[PS-N02] Speech of the value once passes the field speech check", () => {
    expectFieldSpeech([weight.label, "edit", "180"], weight, { value: "180" });
    expectFieldSpeech([`180, ${weight.label}, edit text`], weight, {
      value: "180",
    });
  });

  test("[PS-N02] Speech repeating the value fails the field speech check", () => {
    expectRejected(
      [weight.label, "edit", "180", "180"],
      weight,
      { value: "180" },
      'must speak the value "180" once',
    );
  });

  test("[PS-N02] A typing echo without the affix passes the affix speech check", () => {
    expectNoAffixSpeech(["1"], weight);
    expectNoAffixSpeech(["4"], card);
  });

  test("[PS-N02] A typing echo with the affix fails the affix speech check", () => {
    expect(() => expectNoAffixSpeech(["0", "lbs."], weight)).toThrow(
      "must not speak the suffix",
    );
    expect(() => expectNoAffixSpeech(["4", "image"], card)).toThrow(
      "must not speak the prefix icon",
    );
  });

  test("[PS-N03] The field speech check accepts unavailable speech for an unavailable field and rejects it otherwise", () => {
    const speech = [weight.label, "edit", "dimmed"];
    expectFieldSpeech(speech, weight, { disabled: true });
    expectFieldSpeech([card.label, "edit", "unavailable"], card, {
      disabled: true,
    });
    expectRejected(speech, weight, {}, "must not speak an unavailable state");
    expectRejected(
      [weight.label, "edit"],
      weight,
      { disabled: true },
      "must speak an unavailable state",
    );
  });

  test("[PS-N04] Speech with the error passes the field speech check", () => {
    expectFieldSpeech([card.label, "edit", "4111", checkoutErrorText], card, {
      value: "4111",
      errorText: checkoutErrorText,
    });
  });

  test("[PS-N04] Speech without the error fails the field speech check", () => {
    expectRejected(
      [card.label, "edit", "4111"],
      card,
      { value: "4111", errorText: checkoutErrorText },
      "must speak the error",
    );
  });
});
