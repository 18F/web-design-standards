import { describe, expect, test } from "vitest";
import {
  checkoutErrorText,
  startFixtureServer,
} from "#components/usa-input-prefix-suffix/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  before,
  card,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import {
  expectFieldSpeech,
  expectNoAffixSpeech,
} from "#components/usa-input-prefix-suffix/speech.mjs";

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: before,
});

/** The first digits of the test card number, typed through the reader. */
const cardDigits = card.value.slice(0, 4);

/** Too few digits for any card, so the checkout rejects them. */
const shortNumber = "4111";

/** Where focus is and what the field holds. */
const fieldState = (id) => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.id ?? null,
  value: document.getElementById(id).value,
});

/**
 * Presses `key` and expects focus on `field`, which holds `value`. Returns
 * the key's speech.
 */
async function pressToField(key, field, value) {
  const speech = await reader.press(key);
  await expectAfter(
    reader,
    speech,
    `focus on "${field.label}" holding "${value}"`,
    async () =>
      expect(
        await reader.evaluate(fieldState, field.id),
        `Focus must be on ${field.id} holding "${value}"`,
      ).toEqual({ documentFocused: true, focused: field.id, value }),
  );
  return speech;
}

/**
 * Tab from the sentinel moves focus to the empty `field`, and the speech
 * names its label with an edit role and nothing of its affix.
 */
async function expectTabAnnouncesField(field, options = {}) {
  const speech = await pressToField("Tab", field, "");
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${field.label}" with an edit role and no affix`,
    () => expectFieldSpeech(speech, field, options),
  );
}

/**
 * Types `value` into `field` one key at a time through the reader, and no
 * key's echo speaks the affix. Shift+Tab back to the sentinel and Tab to the
 * field again, and that speech reads the value once beside the label.
 */
async function expectTypedValueReadOnce(field, value) {
  await pressToField("Tab", field, "");
  let typed = "";
  for (const key of value) {
    typed += key;
    const echo = await pressToField(key, field, typed);
    await expectAfter(
      reader,
      echo,
      `the echo of "${key}" to speak no affix`,
      () => expectNoAffixSpeech(echo, field),
    );
  }
  const back = await reader.press("Shift+Tab");
  await expectAfter(reader, back, `focus on #${before}`, async () =>
    expect(
      await reader.evaluate(() => document.activeElement.id),
      "Shift+Tab must return focus to the sentinel",
    ).toBe(before),
  );
  const speech = await pressToField("Tab", field, value);
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${field.label}" with "${value}" once and no affix`,
    () => expectFieldSpeech(speech, field, { value }),
  );
}

describe("prefix variant", () => {
  test("[PS-N01] Tab to the card number field announces its label and an edit role but not the icon", async () => {
    await open("prefix");
    await expectTabAnnouncesField(card);
  });

  test("[PS-N02] Typing and returning to the field read the card digits once and never the icon", async () => {
    await open("prefix");
    await expectTypedValueReadOnce(card, cardDigits);
  });
});

describe("suffix variant", () => {
  test("[PS-N01] Tab to the weight field announces its label and an edit role but not the suffix", async () => {
    await open("suffix");
    await expectTabAnnouncesField(weight);
  });

  test("[PS-N02] Typing and returning to the field read the weight once and never the suffix", async () => {
    await open("suffix");
    await expectTypedValueReadOnce(weight, weight.value);
  });
});

describe("aria-disabled prefix variant", () => {
  test("[PS-N03] Tab to the aria-disabled card number field announces it as unavailable", async () => {
    await open("prefix-aria-disabled");
    await expectTabAnnouncesField(card, { disabled: true });
  });
});

describe("aria-disabled suffix variant", () => {
  test("[PS-N03] Tab to the aria-disabled weight field announces it as unavailable", async () => {
    await open("suffix-aria-disabled");
    await expectTabAnnouncesField(weight, { disabled: true });
  });
});

describe("consumer checkout example", () => {
  test(
    "[PS-N04] Submitting a short card number returns focus to the field and announces the error",
    { timeout: validationTestTimeout },
    async () => {
      await open("checkout");
      await pressToField("Tab", card, "");
      let typed = "";
      for (const key of shortNumber) {
        typed += key;
        await pressToField(key, card, typed);
      }
      const toButton = await reader.press("Tab");
      await expectAfter(reader, toButton, "focus on Review payment", async () =>
        expect(
          await reader.evaluate(() =>
            document.activeElement.textContent.trim(),
          ),
          "Tab must move focus to the submit button",
        ).toBe("Review payment"),
      );
      const speech = await pressToField("Enter", card, shortNumber);
      await expectAfter(
        reader,
        speech,
        `the reader to announce "${card.label}" with the error`,
        () =>
          expectFieldSpeech(speech, card, {
            value: shortNumber,
            errorText: checkoutErrorText,
          }),
      );
    },
  );
});
