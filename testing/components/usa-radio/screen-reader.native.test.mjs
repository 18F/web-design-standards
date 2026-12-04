import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import {
  expectRadioSpeech,
  expectRadioEntrySpeech,
  firstRadioSpeech,
  spokenRadioState,
} from "#components/usa-radio/speech.mjs";
import { normalize } from "#support/native/speech.mjs";
import {
  arrowKeys,
  expectTrustedKeydown,
  pressObservedKey,
  recordKeydowns,
} from "#support/native/trusted-keys.mjs";

const tileDescription =
  "This is optional text that can be used to describe the label in more detail.";
const legend = "Select one historical figure";

const radioState = () => {
  const radios = [...document.querySelectorAll('fieldset input[type="radio"]')];
  return {
    documentFocused: document.hasFocus(),
    focusedValue: radios.find((radio) => radio === document.activeElement)
      ?.value,
    selectedValues: radios
      .filter((radio) => radio.checked)
      .map((radio) => radio.value),
    radioCount: radios.length,
  };
};
const probeState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement?.id,
  checked: [...document.querySelectorAll('input[name="probe"]:checked')].map(
    (input) => input.id,
  ),
});
const probeArrowState = () => ({
  documentFocused: document.hasFocus(),
  events: window.keydownRecords,
  focused: document.activeElement?.id,
  checked: [...document.querySelectorAll('input[name="probe"]:checked')].map(
    (input) => input.id,
  ),
});

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, {
  sentinelId: "before-radio",
});

async function expectRadioState(focusedValue, selectedValues) {
  expect(await reader.evaluate(radioState)).toEqual({
    documentFocused: true,
    focusedValue,
    selectedValues,
    radioCount: 4,
  });
}

/**
 * Press Space on the expected radio and prove one trusted keydown reached it.
 * Observes physical key delivery without handling or cancelling it.
 */
async function pressObservedSpace(expectedId) {
  expect(await reader.evaluate(() => document.activeElement.id)).toBe(
    expectedId,
  );
  await recordKeydowns(reader, [" "]);
  const speech = await reader.press("Space");
  await expectTrustedKeydown(reader, { key: " ", target: expectedId });
  return speech;
}

/**
 * Pass one arrow through the reader and prove one trusted keydown reached the
 * radio that was focused before the key.
 */
async function pressObservedArrow(key) {
  return pressObservedKey(reader, key, { keys: arrowKeys });
}

async function tabIntoSelectedGroup(variant) {
  await openVariant(variant);
  await reader.press("Tab");
  expect((await reader.evaluate(radioState)).selectedValues).toEqual([
    "sojourner-truth",
  ]);
}

/** Native WebKit does not wrap, so reverse arrows start from the second radio. */
async function moveToFrederickDouglass() {
  await reader.passNextKey();
  await reader.press("ArrowRight");
  expect((await reader.evaluate(radioState)).focusedValue).toBe(
    "frederick-douglass",
  );
}

async function tabIntoProbeGroup() {
  await reader.open(`${server.url}/native-prerequisite`);
  await reader.press("Tab");
  expect(await reader.evaluate(probeState)).toEqual({
    documentFocused: true,
    focused: "probe-first",
    checked: ["probe-first"],
  });
}

async function moveToSecondProbe() {
  await reader.passNextKey();
  await reader.press("ArrowRight");
  expect(await reader.evaluate(() => document.activeElement.id)).toBe(
    "probe-second",
  );
}

async function expectProbeArrowMoves(key, from, to) {
  expect(await recordKeydowns(reader, arrowKeys)).toBe(from);
  await reader.passNextKey();
  await reader.press(key);
  expect(await reader.evaluate(probeArrowState)).toEqual({
    documentFocused: true,
    events: [
      {
        key,
        target: from,
        trusted: true,
      },
    ],
    focused: to,
    checked: [to],
  });
}

async function readFirstRadio() {
  await reader.beginBrowse();
  const steps = [];
  const phrases = [];
  let enteredGroup = false;
  const record = (speech) => {
    steps.push(speech);
    phrases.push(...speech);
    const radioSpeech = firstRadioSpeech(steps);
    return radioSpeech
      ? {
          phrases,
          radioSpeech,
        }
      : undefined;
  };
  for (let step = 0; step < 8; step += 1) {
    const speech = await reader.next();
    const found = record(speech);
    if (found) return found;
    const words = normalize(speech.join(" "));
    if (
      !enteredGroup &&
      words.includes(normalize(legend)) &&
      /\bgroup(?:ing)?\b/.test(words)
    ) {
      enteredGroup = true;
      const onEntry = record(await reader.interact());
      if (onEntry) return onEntry;
    }
  }
  expect.fail(
    `Reader cursor did not reach the first radio: ${JSON.stringify(phrases)}`,
  );
}

async function expectDisabledRadioReadInBrowseMode() {
  expect(
    await reader.evaluate(() =>
      [...document.querySelectorAll('input[type="radio"]')]
        .filter((input) => !input.disabled)
        .map((input) => input.value),
    ),
    "radios that are not disabled",
  ).toEqual([]);
  const { radioSpeech } = await readFirstRadio();
  expectRadioSpeech(radioSpeech, "Sojourner Truth", "selected", {
    disabled: true,
  });
  expect((await reader.evaluate(radioState)).focusedValue).toBeUndefined();
}

async function expectLegendBeforeFirstRadio() {
  const { phrases, radioSpeech } = await readFirstRadio();
  const words = normalize(phrases.join(" "));
  expect(words, JSON.stringify(phrases)).toContain(normalize(legend));
  expect(words, JSON.stringify(phrases)).toMatch(/\bgroup(?:ing)?\b/);
  expect(
    words.indexOf(normalize(legend)),
    `The legend must be read before "sojourner truth": ${JSON.stringify(phrases)}`,
  ).toBeLessThan(words.indexOf("sojourner truth"));
  expectRadioSpeech(radioSpeech, "Sojourner Truth", "selected");
}

/** Space on the checked radio, then an arrow, must leave the selection alone. */
async function expectAriaDisabledRejectsActivation(expectedId) {
  expectRadioSpeech(await reader.press("Tab"), "Sojourner Truth", "selected", {
    disabled: true,
  });
  await pressObservedSpace(expectedId);
  expect((await reader.evaluate(radioState)).selectedValues).toEqual([
    "sojourner-truth",
  ]);
  expect(await recordKeydowns(reader, arrowKeys)).toBe(expectedId);
  await reader.passNextKey();
  await reader.press("ArrowRight");
  await expectTrustedKeydown(reader, { key: "ArrowRight", target: expectedId });
  expect(await reader.evaluate(radioState)).toMatchObject({
    documentFocused: true,
    selectedValues: ["sojourner-truth"],
    radioCount: 4,
  });
}

async function expectSpaceSelectsUnselectedGroup(expectedId) {
  const entry = await reader.press("Tab");
  await expectRadioState("sojourner-truth", []);
  expectRadioEntrySpeech(entry, "Sojourner Truth");
  const speech = await pressObservedSpace(expectedId);
  await expectRadioState("sojourner-truth", ["sojourner-truth"]);
  expect(
    spokenRadioState(speech, "Sojourner Truth"),
    JSON.stringify(speech),
  ).toEqual(["selected"]);
}

describe("plain HTML probe", () => {
  /**
   * Scenario: an unstyled native radio starts unchecked, then receives Space.
   * Expected: entry names the radio; trusted Space produces sole selection
   * and explicit selected speech while focus stays on that control.
   */
  test(
    "[RB-N00-entry] Tab names an unchecked plain radio and Space announces it selected",
    { tags: ["prerequisite"] },
    async () => {
      await reader.open(`${server.url}/native-prerequisite?unselected=1`);
      const entry = await reader.press("Tab");
      expect(await reader.evaluate(probeState)).toEqual({
        documentFocused: true,
        focused: "probe-first",
        checked: [],
      });
      expectRadioEntrySpeech(entry, "First probe");
      const speech = await pressObservedSpace("probe-first");
      expect(await reader.evaluate(probeState)).toEqual({
        documentFocused: true,
        focused: "probe-first",
        checked: ["probe-first"],
      });
      expect(
        spokenRadioState(speech, "First probe"),
        JSON.stringify(speech),
      ).toEqual(["selected"]);
    },
  );

  /**
   * Scenario: a native reader sends ArrowRight to an unstyled HTML radio group
   * from the first radio.
   * Expected: a trusted keydown targets the focused radio, then browser focus
   * and the sole checked value move to the other enabled radio. No speech
   * claim is inferred from this prerequisite.
   */
  test(
    "[RB-N00] ArrowRight reaches a plain radio as a trusted key",
    { tags: ["prerequisite"] },
    async () => {
      await tabIntoProbeGroup();
      await expectProbeArrowMoves("ArrowRight", "probe-first", "probe-second");
    },
  );

  /**
   * Scenario: a native reader sends ArrowDown to an unstyled HTML radio group
   * from the first radio.
   * Expected: a trusted keydown targets the focused radio, then browser focus
   * and the sole checked value move to the other enabled radio.
   */
  test(
    "[RB-N00] ArrowDown reaches a plain radio as a trusted key",
    { tags: ["prerequisite"] },
    async () => {
      await tabIntoProbeGroup();
      await expectProbeArrowMoves("ArrowDown", "probe-first", "probe-second");
    },
  );

  /**
   * Scenario: a native reader sends ArrowLeft to an unstyled HTML radio group
   * from the second radio.
   * Expected: a trusted keydown targets the focused radio, then browser focus
   * and the sole checked value move to the other enabled radio.
   */
  test(
    "[RB-N00] ArrowLeft reaches a plain radio as a trusted key",
    { tags: ["prerequisite"] },
    async () => {
      await tabIntoProbeGroup();
      await moveToSecondProbe();
      await expectProbeArrowMoves("ArrowLeft", "probe-second", "probe-first");
    },
  );

  /**
   * Scenario: a native reader sends ArrowUp to an unstyled HTML radio group
   * from the second radio.
   * Expected: a trusted keydown targets the focused radio, then browser focus
   * and the sole checked value move to the other enabled radio.
   */
  test(
    "[RB-N00] ArrowUp reaches a plain radio as a trusted key",
    { tags: ["prerequisite"] },
    async () => {
      await tabIntoProbeGroup();
      await moveToSecondProbe();
      await expectProbeArrowMoves("ArrowUp", "probe-second", "probe-first");
    },
  );
});

describe("default variant", () => {
  test("[RB-N01] Tab announces the selected radio's name, role and state", async () => {
    await openVariant("default");
    const speech = await reader.press("Tab");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N02] ArrowRight moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("default");
    const speech = await pressObservedArrow("ArrowRight");
    await expectRadioState("frederick-douglass", ["frederick-douglass"]);
    expectRadioSpeech(speech, "Frederick Douglass", "selected");
  });

  test("[RB-N02] ArrowDown moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("default");
    const speech = await pressObservedArrow("ArrowDown");
    await expectRadioState("frederick-douglass", ["frederick-douglass"]);
    expectRadioSpeech(speech, "Frederick Douglass", "selected");
  });

  test("[RB-N02] ArrowLeft moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("default");
    await moveToFrederickDouglass();
    const speech = await pressObservedArrow("ArrowLeft");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N02] ArrowUp moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("default");
    await moveToFrederickDouglass();
    const speech = await pressObservedArrow("ArrowUp");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N04] Space on the selected radio keeps it selected", async () => {
    await openVariant("default");
    expectRadioSpeech(await reader.press("Tab"), "Sojourner Truth", "selected");
    await pressObservedSpace("historical-truth");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
  });

  test("[RB-N05] Browse navigation announces a native disabled radio's name, role, state and unavailable status", async () => {
    await openVariant("disabled");
    await expectDisabledRadioReadInBrowseMode();
  });

  /**
   * Scenario: with a screen reader running, Tab into the aria-disabled group,
   * press Space on the checked first radio, then press ArrowRight through the
   * reader.
   * Expected: the reader announces the radio as unavailable and the first radio
   * stays the only selected option.
   */
  test(
    "[RB-N06] An aria-disabled radio announces unavailable and keeps its selection",
    { tags: ["RB-ARIA-DISABLED"] },
    async () => {
      await openVariant("aria-disabled");
      await expectAriaDisabledRejectsActivation("historical-truth");
    },
  );

  test("[RB-N07] Reading into the group announces its legend before the radio options", async () => {
    await openVariant("default");
    await expectLegendBeforeFirstRadio();
  });
});

describe("tile variant", () => {
  test("[RB-N01] Tab announces the selected radio's name, role and state", async () => {
    await openVariant("tile");
    const speech = await reader.press("Tab");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N02] ArrowRight moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("tile");
    const speech = await pressObservedArrow("ArrowRight");
    await expectRadioState("frederick-douglass", ["frederick-douglass"]);
    expectRadioSpeech(speech, "Frederick Douglass", "selected", {
      description: tileDescription,
    });
  });

  test("[RB-N02] ArrowDown moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("tile");
    const speech = await pressObservedArrow("ArrowDown");
    await expectRadioState("frederick-douglass", ["frederick-douglass"]);
    expectRadioSpeech(speech, "Frederick Douglass", "selected", {
      description: tileDescription,
    });
  });

  test("[RB-N02] ArrowLeft moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("tile");
    await moveToFrederickDouglass();
    const speech = await pressObservedArrow("ArrowLeft");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N02] ArrowUp moves the selection and announces the newly selected radio", async () => {
    await tabIntoSelectedGroup("tile");
    await moveToFrederickDouglass();
    const speech = await pressObservedArrow("ArrowUp");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
    expectRadioSpeech(speech, "Sojourner Truth", "selected");
  });

  test("[RB-N04] Space on the selected radio keeps it selected", async () => {
    await openVariant("tile");
    expectRadioSpeech(await reader.press("Tab"), "Sojourner Truth", "selected");
    await pressObservedSpace("historical-truth-2");
    await expectRadioState("sojourner-truth", ["sojourner-truth"]);
  });

  test("[RB-N05] Browse navigation announces a native disabled radio's name, role, state and unavailable status", async () => {
    await openVariant("disabled-tile");
    await expectDisabledRadioReadInBrowseMode();
  });

  /**
   * Scenario: with a screen reader running, Tab into the aria-disabled tile
   * group, press Space on the checked first radio, then press ArrowRight
   * through the reader.
   * Expected: the reader announces the radio as unavailable and the first radio
   * stays the only selected option.
   */
  test(
    "[RB-N06] An aria-disabled radio announces unavailable and keeps its selection",
    { tags: ["RB-ARIA-DISABLED"] },
    async () => {
      await openVariant("aria-disabled-tile");
      await expectAriaDisabledRejectsActivation("historical-truth-2");
    },
  );

  test("[RB-N07] Reading into the group announces its legend before the radio options", async () => {
    await openVariant("tile");
    await expectLegendBeforeFirstRadio();
  });

  test("[RB-N08] Arrowing to a tile announces its description with its name, role and state", async () => {
    await openVariant("tile");
    await reader.press("Tab");
    await reader.passNextKey();
    const speech = await reader.press("ArrowRight");
    expect((await reader.evaluate(radioState)).selectedValues).toEqual([
      "frederick-douglass",
    ]);
    expectRadioSpeech(speech, "Frederick Douglass", "selected", {
      description: tileDescription,
    });
  });
});

describe("unselected variant", () => {
  test("[RB-N03] Space selects a radio in an unselected group and announces selected", async () => {
    await openVariant("unselected");
    await expectSpaceSelectsUnselectedGroup("historical-truth");
  });
});

describe("unselected tile variant", () => {
  test("[RB-N03] Space selects a radio in an unselected group and announces selected", async () => {
    await openVariant("unselected-tile");
    await expectSpaceSelectsUnselectedGroup("historical-truth-2");
  });
});

describe("consumer hint example", () => {
  test("[RB-N09] Reading a radio announces the group's associated hint without losing the label", async () => {
    await openVariant("hint");
    const speech = await reader.press("Tab");
    expect((await reader.evaluate(radioState)).focusedValue).toBe(
      "sojourner-truth",
    );
    expectRadioSpeech(speech, "Sojourner Truth", "selected", {
      description: "Choose the historical figure whose portrait you want.",
    });
  });
});

describe("consumer validation example", () => {
  test(
    "[RB-N10] Returning to an invalid radio announces the application's associated error and correction",
    async () => {
      await openVariant("validation");
      await reader.press("Tab");
      await reader.press("Tab");
      expect(
        await reader.evaluate(() => document.activeElement?.textContent.trim()),
      ).toBe("Continue");
      await reader.press("Enter");
      expect(
        await reader.evaluate(() => ({
          focused: document.activeElement?.value,
          invalid: document
            .querySelector('input[value="sojourner-truth"]')
            .getAttribute("aria-invalid"),
          errorHidden: document.querySelector("#radio-error-region").hidden,
        })),
      ).toEqual({
        focused: "sojourner-truth",
        invalid: "true",
        errorHidden: false,
      });
      // Leave backwards and re-enter forwards: an unselected group may
      // legitimately enter on its last option with Shift+Tab.
      await reader.press("Shift+Tab");
      expect(await reader.evaluate(() => document.activeElement.id)).toBe(
        "before-radio",
      );
      const speech = await reader.press("Tab");
      await expectRadioState("sojourner-truth", []);
      expectRadioEntrySpeech(speech, "Sojourner Truth", {
        description: "Select one historical figure before continuing.",
      });
      expect(normalize(speech.join(" ")), JSON.stringify(speech)).toMatch(
        /\binvalid(?: entry)?\b/,
      );
    },
    validationTestTimeout,
  );

  /**
   * The invalid-return test keeps its historical identifier. The suffix gives
   * the separate recovery behavior a stable, distinct result identifier.
   */
  test(
    "[RB-N10-recovery] Correcting an invalid radio clears its error and obsolete spoken description",
    async () => {
      await openVariant("validation");
      const entry = await reader.press("Tab");
      await expectRadioState("sojourner-truth", []);
      expectRadioEntrySpeech(entry, "Sojourner Truth");
      await reader.press("Tab");
      await reader.press("Enter");
      expect((await reader.evaluate(radioState)).focusedValue).toBe(
        "sojourner-truth",
      );
      const corrected = await pressObservedSpace("historical-truth");
      await expectRadioState("sojourner-truth", ["sojourner-truth"]);
      expect(
        spokenRadioState(corrected, "Sojourner Truth"),
        JSON.stringify(corrected),
      ).toEqual(["selected"]);
      expect(
        await reader.evaluate(() => ({
          selected: document.querySelector('input[value="sojourner-truth"]')
            .checked,
          invalid: document
            .querySelector('input[value="sojourner-truth"]')
            .getAttribute("aria-invalid"),
          errorHidden: document.querySelector("#radio-error-region").hidden,
        })),
      ).toEqual({
        selected: true,
        invalid: null,
        errorHidden: true,
      });
      await reader.press("Tab");
      const returned = await reader.press("Shift+Tab");
      expectRadioSpeech(returned, "Sojourner Truth", "selected", {
        description: "Choose one historical figure before continuing.",
      });
      expect(normalize(returned.join(" "))).not.toMatch(/\binvalid\b/);
      expect(normalize(returned.join(" "))).not.toContain(
        "select one historical figure before continuing",
      );
    },
    validationTestTimeout,
  );

  test("[RB-N11] A required radio group announces its required state and instructions", async () => {
    await openVariant("validation");
    const speech = await reader.press("Tab");
    await expectRadioState("sojourner-truth", []);
    expectRadioEntrySpeech(speech, "Sojourner Truth", {
      description: "Choose one historical figure before continuing.",
    });
    expect(normalize(speech.join(" ")), JSON.stringify(speech)).toMatch(
      /\brequired\b/,
    );
  });
});

describe("consumer asynchronous status example", () => {
  test("[RB-N12] An asynchronous selection status is announced without moving focus", async () => {
    await openVariant("status");
    await reader.press("Tab");
    expect(
      await reader.evaluate(
        () => document.querySelector("#radio-status").textContent,
      ),
    ).toBe("");
    await reader.passNextKey();
    const speech = await reader.press("ArrowRight");
    await expectRadioState("frederick-douglass", ["frederick-douglass"]);
    expect(
      await reader.evaluate(
        () => document.querySelector("#radio-status").textContent,
      ),
    ).toBe("Selection saved: Frederick Douglass.");
    expect(normalize(speech.join(" ")), JSON.stringify(speech)).toContain(
      "selection saved frederick douglass",
    );
  });
});
