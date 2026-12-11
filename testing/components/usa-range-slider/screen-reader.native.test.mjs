import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-range-slider/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize, unavailable } from "#support/native/speech.mjs";
import { arrowKeys, pressObservedKey } from "#support/native/trusted-keys.mjs";
import {
  hasSliderRole,
  spokenValueTexts,
} from "#components/usa-range-slider/speech.mjs";
import {
  initialValue,
  maximum,
  settledState,
  sliderId,
  step,
} from "#components/usa-range-slider/slider.mjs";

const label = "Range slider";

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, {
  sentinelId: "before-range-slider",
});

/** Runs in the page: real document focus and the slider's value and text. */
const readerSliderState = (id) => {
  const slider = document.getElementById(id);
  return {
    focused: document.hasFocus() && document.activeElement === slider,
    value: slider.value,
    valuetext: slider.getAttribute("aria-valuetext"),
  };
};

/**
 * Passes one ArrowRight through the reader and proves one trusted keydown
 * reached the slider that was focused before the key.
 */
async function pressObservedArrowRight() {
  return pressObservedKey(reader, "ArrowRight", { keys: arrowKeys });
}

/**
 * Tabs from the sentinel to the slider with native keys and returns the
 * speech of that Tab, after proving focus reached the slider unchanged.
 */
async function tabToSliderWithReader(valuetext) {
  const speech = await reader.press("Tab");
  await expectAfter(reader, speech, `focus on "${label}"`, async () =>
    expect(await reader.evaluate(readerSliderState, sliderId)).toEqual({
      focused: true,
      value: String(initialValue),
      valuetext,
    }),
  );
  return speech;
}

/**
 * Tab to the slider speaks its label, the slider role and exactly one value
 * text, `valuetext`, and says unavailable only when `disabled`.
 */
async function expectTabAnnouncesSlider(valuetext, { disabled = false } = {}) {
  const speech = await tabToSliderWithReader(valuetext);
  await expectAfter(
    reader,
    speech,
    `the reader to announce "${label}", a slider role and "${valuetext}"`,
    () => {
      const words = ` ${normalize(speech.join(" "))} `;
      expect(words).toContain(` ${normalize(label)} `);
      expect(hasSliderRole(speech), "Speech must have a slider role").toBe(
        true,
      );
      expect(spokenValueTexts(speech)).toEqual([normalize(valuetext)]);
      if (disabled) expect(words).toMatch(unavailable);
      else expect(words).not.toMatch(unavailable);
    },
  );
}

describe("plain HTML probe", () => {
  /**
   * Scenario: a native reader sends ArrowRight to an unstyled HTML range
   * input at 20.
   * Expected: a trusted keydown targets the focused slider, its value moves
   * one step and focus stays. No speech claim is inferred from this
   * prerequisite.
   */
  test(
    "[RS-N00] ArrowRight reaches a plain slider as a trusted key",
    { tags: ["prerequisite"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite`);
      await reader.press("Tab");
      expect(await reader.evaluate(readerSliderState, "probe")).toEqual({
        focused: true,
        value: String(initialValue),
        valuetext: null,
      });
      await pressObservedArrowRight();
      expect(await reader.evaluate(readerSliderState, "probe")).toEqual({
        focused: true,
        value: String(initialValue + step),
        valuetext: null,
      });
    },
  );
});

describe("default variant", () => {
  test("[RS-N01] Tab announces the label, the slider role and the value text", async () => {
    await openVariant("default");
    await expectTabAnnouncesSlider(settledState(initialValue).valuetext);
  });

  test("[RS-N02] ArrowRight announces the new value text while focus stays on the slider", async () => {
    await openVariant("default");
    await tabToSliderWithReader(settledState(initialValue).valuetext);
    const speech = await pressObservedArrowRight();
    const { value, valuetext } = settledState(initialValue + step);
    expect(await reader.evaluate(readerSliderState, sliderId)).toEqual({
      focused: true,
      value,
      valuetext,
    });
    expect(
      spokenValueTexts(speech),
      `Speech: ${JSON.stringify(speech)}`,
    ).toEqual([normalize(valuetext)]);
  });
});

describe("unit configuration", () => {
  test("[RS-N03] Tab announces the value text with its unit", async () => {
    await openVariant("unit");
    await expectTabAnnouncesSlider(`${initialValue} percent of ${maximum}`);
  });
});

describe("aria-disabled variant", () => {
  test("[RS-N04] Tab announces the aria-disabled slider as unavailable", async () => {
    await openVariant("aria-disabled");
    await expectTabAnnouncesSlider(settledState(initialValue).valuetext, {
      disabled: true,
    });
  });
});
