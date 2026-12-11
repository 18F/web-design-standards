import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-time-picker/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { expectClearButtonSpeech } from "#components/usa-combo-box/speech.mjs";
import {
  expectTimeOptionSpeech,
  expectTimePickerSpeech,
  expectTimeValueSpeech,
  timePhrase,
} from "#components/usa-time-picker/speech.mjs";
import { timePickerHint } from "#components/usa-time-picker/assertions.mjs";
import { normalize } from "#support/native/speech.mjs";
import { pressObservedKey } from "#support/native/trusted-keys.mjs";

const correction =
  "Select an appointment time from the list before continuing.";

const timePickerState = () => {
  const combo = document.querySelector("#time-picker-example .usa-combo-box");
  const input = combo.querySelector('[role="combobox"]');
  const list = combo.querySelector('[role="listbox"]');
  const active = document.activeElement;
  return {
    documentFocused: document.hasFocus(),
    focusedId: active?.id || "",
    focusedRole: active?.getAttribute("role"),
    focusedText: active?.textContent?.trim() || "",
    inputValue: input.value,
    selectValue: combo.querySelector("select").value,
    expanded: input.getAttribute("aria-expanded"),
    activeDescendant: input.getAttribute("aria-activedescendant"),
    listHidden: list.hidden,
    optionCount: list.querySelectorAll('[role="option"]').length,
  };
};

/** Runs in the page: the option the input names as its active descendant. */
const highlightedOption = () => {
  const input = document.querySelector(
    '#time-picker-example [role="combobox"]',
  );
  const option = document.getElementById(
    input.getAttribute("aria-activedescendant") || "",
  );
  return {
    id: option?.id || "",
    role: option?.getAttribute("role") ?? null,
    text: option?.textContent?.trim() || "",
    position: option?.getAttribute("aria-posinset") ?? null,
    size: option?.getAttribute("aria-setsize") ?? null,
  };
};
const collapsedEmpty = {
  documentFocused: true,
  focusedId: "appointment-time",
  inputValue: "",
  selectValue: "",
  expanded: "false",
  listHidden: true,
};

const {
  reader,
  server,
  open: openVariant,
} = useNativeReader(startFixtureServer, {
  sentinelId: "before-time-picker",
});

const focusedClasses = () =>
  reader.evaluate(() => [...document.activeElement.classList]);

/** The capture `speech` left focus on the clear button. */
async function expectClearButtonFocused(speech) {
  await expectAfter(reader, speech, "focus on the clear button", async () =>
    expect(await focusedClasses()).toContain("usa-combo-box__clear-input"),
  );
}

/**
 * Types `value` one character at a time and returns the last character's
 * capture.
 */
async function typeText(value) {
  let speech = [];
  for (const character of value) speech = await reader.press(character);
  return speech;
}

/**
 * Shift+Tab to the sentinel, then Tab back: the return speech must carry the
 * committed time on its own.
 */
async function expectReturnSpeaksTime(value) {
  await reader.press("Shift+Tab");
  expect(await reader.evaluate(() => document.activeElement.id)).toBe(
    "before-time-picker",
  );
  const speech = await reader.press("Tab");
  expectTimePickerSpeech(speech, { value, expanded: false });
  return speech;
}

/**
 * Types `query`, whose last character highlights the time `name` at
 * `position` of `count` as the input's active descendant, then moves DOM
 * focus to that option with a trusted ArrowDown. The ArrowDown capture must
 * speak the time and its position, as VoiceOver does, unless it is silent:
 * Chromium's exposed focus follows aria-activedescendant, so NVDA speaks the
 * time when the typed character highlights it and nothing when ArrowDown
 * focuses the option it already treats as focused. A silent ArrowDown passes
 * only when the last typed character's capture spoke the time and its
 * position and focus landed on that same option. Returns the focused option
 * id.
 */
async function expectHighlightedTimeSpoken(query, { name, count, position }) {
  const highlightSpeech = await typeText(query);
  const typed = await reader.evaluate(timePickerState);
  expect(typed).toMatchObject({
    documentFocused: true,
    focusedId: "appointment-time",
    inputValue: query,
    expanded: "true",
    optionCount: count,
  });
  expect(
    await reader.evaluate(highlightedOption),
    "Highlighted option after typing",
  ).toEqual({
    id: typed.activeDescendant,
    role: "option",
    text: name,
    position: String(position),
    size: String(count),
  });
  const optionSpeech = await pressObservedKey(reader, "ArrowDown", {
    target: "appointment-time",
  });
  const state = await reader.evaluate(timePickerState);
  expect(state).toMatchObject({
    documentFocused: true,
    focusedRole: "option",
    focusedText: name,
    expanded: "true",
    optionCount: count,
  });
  expect(state.focusedId).toBe(typed.activeDescendant);
  expect(state.activeDescendant).toBe(state.focusedId);
  expect(
    await reader.evaluate(() => ({
      position: document.activeElement.getAttribute("aria-posinset"),
      size: document.activeElement.getAttribute("aria-setsize"),
    })),
  ).toEqual({ position: String(position), size: String(count) });
  const spoken = normalize(optionSpeech.join(" "))
    ? optionSpeech
    : highlightSpeech;
  await expectAfter(
    reader,
    spoken,
    `${name} to be spoken as ${position} of ${count}`,
    () => expectTimeOptionSpeech(spoken, name, position, count),
  );
  return state.focusedId;
}

async function expectAriaDisabledEntry() {
  await openVariant("aria-disabled");
  const speech = await reader.press("Tab");
  expect(await reader.evaluate(timePickerState)).toMatchObject(collapsedEmpty);
  expect(
    await reader.evaluate(() =>
      document.querySelector('[role="combobox"]').getAttribute("aria-disabled"),
    ),
  ).toBe("true");
  expectTimePickerSpeech(speech, { disabled: true });
}

async function submitEmptyValidation() {
  await openVariant("validation");
  await reader.press("Tab");
  await reader.press("Tab");
  expect(
    await reader.evaluate(() => document.activeElement.textContent.trim()),
  ).toBe("Continue");
  await reader.press("Enter");
}

const validationState = () => {
  const input = document.querySelector('[role="combobox"]');
  return {
    focus: document.activeElement.id,
    invalid: input.getAttribute("aria-invalid"),
    describedBy: (input.getAttribute("aria-describedby") || "").split(/\s+/),
    errorHidden: document.querySelector("#appointment-time-error-region")
      .hidden,
    selected: document.querySelector(".usa-combo-box select").value,
  };
};

/**
 * Environment prerequisites, not product coverage, built on the Guidepup press
 * and ignoreNextKeyCombination APIs and native Tab keys.
 * Scenario: a bare page with a plain input and a role=button anchor, without
 * USWDS assets.
 * Expected: the screen reader passes trusted typing, arrow and Tab keys to
 * those controls.
 */
describe("plain HTML probe", { tags: ["prerequisite"] }, () => {
  /**
   * Scenario: Tab to a plain input, type, then pass an arrow through the
   * reader.
   * Expected: trusted keys reach that input and the native caret moves.
   */
  test("[TP-N00] Reader delivers trusted typing and arrow keys to a plain input", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    await reader.press("Tab");
    expect(
      await reader.evaluate(() => ({
        focused: document.activeElement.id,
        documentFocused: document.hasFocus(),
      })),
    ).toEqual({ focused: "probe", documentFocused: true });
    await pressObservedKey(reader, "a", { target: "probe", pass: false });
    expect(
      await reader.evaluate(() => document.querySelector("#probe").value),
    ).toBe("a");
    await pressObservedKey(reader, "ArrowLeft", { target: "probe" });
    expect(
      await reader.evaluate(() => ({
        documentFocused: document.hasFocus(),
        focused: document.activeElement.id,
        value: document.querySelector("#probe").value,
        caret: document.querySelector("#probe").selectionStart,
      })),
    ).toEqual({
      documentFocused: true,
      focused: "probe",
      value: "a",
      caret: 0,
    });
  });

  /**
   * Scenario: Tab from a plain input through a role=button anchor to the
   * after-button, then Shift+Tab back to the anchor.
   * Expected: each key reaches the next named control, and anchor speech
   * proves Tab reaches links (Safari keyboard navigation) rather than a
   * stored preference value.
   */
  test("[TP-N00-tab] Native Tab and Shift+Tab reach a plain anchor and button", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    await reader.press("Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "probe",
    );
    const forward = await reader.press("Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "probe-link",
    );
    expect(
      normalize(forward.join(" ")),
      `Speech: ${JSON.stringify(forward)}`,
    ).toContain("open plain anchor");
    expect(
      normalize(forward.join(" ")),
      `Speech: ${JSON.stringify(forward)}`,
    ).toMatch(/\bbutton\b/);
    await reader.press("Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "after-time-picker",
    );
    const backward = await reader.press("Shift+Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "probe-link",
    );
    expect(
      normalize(backward.join(" ")),
      `Speech: ${JSON.stringify(backward)}`,
    ).toContain("open plain anchor");
  });
});

describe("default variant", () => {
  /**
   * Scenario: Tab from the sentinel to the empty input.
   * Expected: the Tab capture names the appointment time combo box and its
   * collapsed state.
   * Source: https://designsystem.digital.gov/components/time-picker/accessibility-tests/
   */
  test("[TP-N01] Tab announces the label, combo box role and collapsed state", async () => {
    await openVariant("default");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(timePickerState)).toMatchObject({
      ...collapsedEmpty,
      focusedRole: "combobox",
    });
    expectTimePickerSpeech(speech, { expanded: false });
  });

  /**
   * Scenario: type "1p", which highlights 1:00pm among all 48 times, then
   * pass ArrowDown twice through the reader.
   * Expected: the first ArrowDown moves DOM focus to 1:00pm, which is named
   * as 27 of 48 by that ArrowDown or by the typed p that highlighted it; the
   * second names 1:30pm as 28 of 48.
   */
  test("[TP-N03] ArrowDown reaches the highlighted time and the next time with their positions announced", async () => {
    await openVariant("default");
    await reader.press("Tab");
    const optionId = await expectHighlightedTimeSpoken("1p", {
      name: "1:00pm",
      count: 48,
      position: 27,
    });
    const speech = await pressObservedKey(reader, "ArrowDown", {
      target: optionId,
    });
    expect(await reader.evaluate(timePickerState)).toMatchObject({
      documentFocused: true,
      focusedRole: "option",
      focusedText: "1:30pm",
      expanded: "true",
    });
    expectTimeOptionSpeech(speech, "1:30pm", 28, 48);
  });

  /**
   * Scenario: type "4p", move into 4:00pm, named with its position when
   * highlighted or focused, and press Enter.
   * Expected: the time commits, the list collapses, focus returns to the
   * input, the Enter capture speaks the time and a return visit repeats it.
   */
  test("[TP-N04] Enter on a time announces the committed time", async () => {
    await openVariant("default");
    await reader.press("Tab");
    const optionId = await expectHighlightedTimeSpoken("4p", {
      name: "4:00pm",
      count: 48,
      position: 33,
    });
    const speech = await pressObservedKey(reader, "Enter", {
      target: optionId,
      pass: false,
    });
    expect(await reader.evaluate(timePickerState)).toMatchObject({
      ...collapsedEmpty,
      inputValue: "4:00pm",
      selectValue: "16:00",
    });
    expectTimeValueSpeech(speech, "4:00pm");
    await expectReturnSpeaksTime("4:00pm");
  });

  /**
   * Scenario: Tab into the default time picker, whose template input is
   * described by the hint "Select a time from the dropdown. Type into the
   * input to filter options." before enhancement.
   * Expected: the Tab capture speaks the hint and the input is still
   * described by it.
   */
  test(
    "[TP-N09] Tab announces the hint written into the template",
    { tags: ["TP-HINT-RELATION-MISSING", "CX-HINT-RELATION-MISSING"] },
    async () => {
      await openVariant("default");
      const speech = await reader.press("Tab");
      expect(await reader.evaluate(timePickerState)).toMatchObject({
        documentFocused: true,
        focusedId: "appointment-time",
        expanded: "false",
      });
      await expectAfter(
        reader,
        speech,
        "the input to be described by the hint",
        async () =>
          expect(
            (
              await reader.evaluate(
                () =>
                  document
                    .querySelector('[role="combobox"]')
                    .getAttribute("aria-describedby") ?? "",
              )
            ).split(/\s+/),
            "Input must be described by the hint",
          ).toContain("appointment-time-hint"),
      );
      expectTimePickerSpeech(speech, { description: timePickerHint });
    },
  );
});

describe("default value variant", () => {
  /**
   * Scenario: Tab into a time picker preset to 1:00pm by the template input
   * value.
   * Expected: the Tab capture names 1:00pm with the label, role and collapsed
   * state, and the input and select agree.
   */
  test("[TP-N02] Tab announces the preset time while collapsed", async () => {
    await openVariant("default-value");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(timePickerState)).toMatchObject({
      ...collapsedEmpty,
      inputValue: "1:00pm",
      selectValue: "13:00",
    });
    expectTimePickerSpeech(speech, { value: "1:00pm", expanded: false });
  });

  /**
   * Scenario: Tab to the clear button, press Enter, then return to the input.
   * A reader may consume Enter and run the native button action, so the
   * trusted click is observed instead of a keydown.
   * Expected: the named button empties input and select, and the return
   * visit no longer speaks 1:00pm.
   */
  test("[TP-N08] The clear button is announced and activating it empties the time", async () => {
    await openVariant("default-value");
    await reader.press("Tab");
    const buttonSpeech = await reader.press("Tab");
    await expectClearButtonFocused(buttonSpeech);
    expectClearButtonSpeech(buttonSpeech);
    await reader.evaluate(() => {
      window.timeClearClicks = [];
      document.querySelector(".usa-combo-box__clear-input").addEventListener(
        "click",
        (event) =>
          window.timeClearClicks.push({
            trusted: event.isTrusted,
            currentTarget: event.currentTarget.className,
          }),
        { capture: true },
      );
    });
    await reader.press("Enter");
    expect(await reader.evaluate(() => window.timeClearClicks)).toEqual([
      { trusted: true, currentTarget: "usa-combo-box__clear-input" },
    ]);
    expect(await reader.evaluate(timePickerState)).toMatchObject(
      collapsedEmpty,
    );
    await reader.press("Shift+Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "before-time-picker",
    );
    const speech = await reader.press("Tab");
    expectTimePickerSpeech(speech, { expanded: false });
    expect(normalize(speech.join(" "))).not.toMatch(timePhrase("1:00pm"));
  });
});

describe("aria-disabled variant", () => {
  test("[TP-N05] Tab announces the time picker as unavailable", async () => {
    await expectAriaDisabledEntry();
  });

  /**
   * Scenario: after the unavailable entry, send a trusted key to the input.
   * Expected: text, selection and popup state stay unchanged. Speech alone
   * saying "unavailable" is not enough.
   */
  test(
    "[TP-N05] Typing a digit leaves the aria-disabled time picker unchanged",
    { tags: ["CX-ARIA-DISABLED"] },
    async () => {
      await expectAriaDisabledEntry();
      await pressObservedKey(reader, "1", {
        target: "appointment-time",
        pass: false,
      });
      expect(await reader.evaluate(timePickerState)).toMatchObject(
        collapsedEmpty,
      );
    },
  );

  /**
   * Scenario: after the unavailable entry, pass a trusted ArrowDown through
   * the reader to the input.
   * Expected: the keydown reaches the input, and the list stays collapsed with
   * the input and select still empty.
   */
  test(
    "[TP-N05] ArrowDown leaves the aria-disabled time picker collapsed",
    { tags: ["CX-ARIA-DISABLED"] },
    async () => {
      await expectAriaDisabledEntry();
      await pressObservedKey(reader, "ArrowDown", {
        target: "appointment-time",
      });
      expect(await reader.evaluate(timePickerState)).toMatchObject(
        collapsedEmpty,
      );
    },
  );
});

describe("consumer validation example", () => {
  /**
   * Scenario: open the consumer validation example, whose template input is
   * required and described by the hint before enhancement, and Tab into the
   * empty time picker.
   * Expected: the input is focused and required, and the Tab capture speaks
   * the required state and the hint.
   */
  test(
    "[TP-N07] Tab announces the required state and the hint",
    { tags: ["TP-HINT-RELATION-MISSING", "CX-HINT-RELATION-MISSING"] },
    async () => {
      await openVariant("validation");
      const speech = await reader.press("Tab");
      expect(await reader.evaluate(timePickerState)).toMatchObject({
        documentFocused: true,
        focusedId: "appointment-time",
        inputValue: "",
        selectValue: "",
      });
      await expectAfter(
        reader,
        speech,
        "the time picker input to be required",
        async () =>
          expect(
            await reader.evaluate(
              () => document.querySelector('[role="combobox"]').required,
            ),
            "Time picker input must be required",
          ).toBe(true),
      );
      expectTimePickerSpeech(speech, { description: timePickerHint });
      expect(
        normalize(speech.join(" ")),
        `Speech: ${JSON.stringify(speech)}`,
      ).toMatch(/\brequired\b/);
    },
  );

  /**
   * Scenario: submit empty, leave the invalid input, return by Tab. The
   * consumer-owned validation script sets the error, not shipped component
   * logic.
   * Expected: the return capture speaks invalid state and the correction.
   */
  test("[TP-N06] Returning after an empty submission announces the correction", async () => {
    await submitEmptyValidation();
    const state = await reader.evaluate(validationState);
    expect(state).toMatchObject({
      focus: "appointment-time",
      invalid: "true",
      errorHidden: false,
      selected: "",
    });
    expect(state.describedBy).toContain("appointment-time-error");
    await reader.press("Shift+Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "before-time-picker",
    );
    const speech = await reader.press("Tab");
    expectTimePickerSpeech(speech, { description: correction });
    expect(
      normalize(speech.join(" ")),
      `Speech: ${JSON.stringify(speech)}`,
    ).toMatch(/\binvalid(?: data| entry)?\b/);
  });

  /**
   * Scenario: submit empty, type the full time "10:30am" and commit it with
   * Enter from the input, pass the clear button to Continue, then Shift+Tab
   * back through the clear button to the input.
   * Expected: the return capture speaks 10:30am and no obsolete invalid state
   * or correction.
   */
  test(
    "[TP-N06-recovery] A corrected time drops the obsolete error speech",
    async () => {
      await submitEmptyValidation();
      expect((await reader.evaluate(validationState)).invalid).toBe("true");
      await typeText("10:30am");
      await pressObservedKey(reader, "Enter", {
        target: "appointment-time",
        pass: false,
      });
      expect(await reader.evaluate(timePickerState)).toMatchObject({
        documentFocused: true,
        focusedId: "appointment-time",
        inputValue: "10:30am",
        selectValue: "10:30",
        expanded: "false",
      });
      const state = await reader.evaluate(validationState);
      expect(state).toMatchObject({ invalid: null, errorHidden: true });
      expect(state.describedBy).not.toContain("appointment-time-error");
      await expectClearButtonFocused(await reader.press("Tab"));
      await reader.press("Tab");
      expect(
        await reader.evaluate(() => document.activeElement.textContent.trim()),
      ).toBe("Continue");
      await expectClearButtonFocused(await reader.press("Shift+Tab"));
      const speech = await reader.press("Shift+Tab");
      expect(await reader.evaluate(() => document.activeElement.id)).toBe(
        "appointment-time",
      );
      expectTimePickerSpeech(speech, { value: "10:30am", expanded: false });
      expect(normalize(speech.join(" "))).not.toMatch(/\binvalid\b/);
      expect(normalize(speech.join(" "))).not.toContain(normalize(correction));
    },
    validationTestTimeout,
  );
});

describe("limits configuration", () => {
  /**
   * Scenario: in the limits configuration, type "2:45p", move into 2:45pm
   * and press Enter.
   * Expected: 2:45pm is named as 24 of the 33 allowed times when highlighted
   * or focused, Enter speaks it as the committed time and a return visit
   * repeats it.
   */
  test("[TP-N10] Typing 2:45p, ArrowDown and Enter announce 2:45pm as 24 of 33 and then as the time", async () => {
    await openVariant("limits");
    await reader.press("Tab");
    const optionId = await expectHighlightedTimeSpoken("2:45p", {
      name: "2:45pm",
      count: 33,
      position: 24,
    });
    const speech = await pressObservedKey(reader, "Enter", {
      target: optionId,
      pass: false,
    });
    expect(await reader.evaluate(timePickerState)).toMatchObject({
      ...collapsedEmpty,
      inputValue: "2:45pm",
      selectValue: "14:45",
    });
    expectTimeValueSpeech(speech, "2:45pm");
    await expectReturnSpeaksTime("2:45pm");
  });
});
