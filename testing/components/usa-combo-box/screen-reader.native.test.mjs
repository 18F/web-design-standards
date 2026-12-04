import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-combo-box/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  expectClearButtonSpeech,
  expectComboSpeech,
  expectOptionSpeech,
  expectValueSpeech,
} from "#components/usa-combo-box/speech.mjs";
import { normalize } from "#support/native/speech.mjs";
import { pressObservedKey } from "#support/native/trusted-keys.mjs";

const hint = "Choose one fruit from the available options.";
const correction = "Select a fruit from the list before continuing.";

const comboState = () => {
  const combo = document.querySelector("#combo-box-example .usa-combo-box");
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
const collapsedEmpty = {
  documentFocused: true,
  focusedId: "fruit",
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
  sentinelId: "before-combo-box",
});

const focusedClasses = () =>
  reader.evaluate(() => [...document.activeElement.classList]);

/** The capture `speech` left focus on the clear button. */
async function expectClearButtonFocused(speech) {
  await expectAfter(reader, speech, "focus on the clear button", async () =>
    expect(await focusedClasses()).toContain("usa-combo-box__clear-input"),
  );
}

async function typeText(value) {
  for (const character of value) await reader.press(character);
}

/**
 * Shift+Tab to the sentinel, then Tab back: the return speech must carry the
 * committed value on its own.
 */
async function expectReturnSpeaksValue(value) {
  await reader.press("Shift+Tab");
  expect(await reader.evaluate(() => document.activeElement.id)).toBe(
    "before-combo-box",
  );
  const speech = await reader.press("Tab");
  expectComboSpeech(speech, { value, expanded: false });
  return speech;
}

/**
 * Types `query`, moves into the option at `position` of `count` with a
 * trusted ArrowDown, commits it with Enter and checks each capture.
 */
async function expectFilteredChoiceSpoken(
  variant,
  { query, label, value, count, position },
) {
  await openVariant(variant);
  expectComboSpeech(await reader.press("Tab"), { expanded: false });
  await typeText(query);
  expect(await reader.evaluate(comboState)).toMatchObject({
    documentFocused: true,
    focusedId: "fruit",
    inputValue: query,
    expanded: "true",
    optionCount: count,
  });
  const optionSpeech = await pressObservedKey(reader, "ArrowDown", {
    target: "fruit",
  });
  const state = await reader.evaluate(comboState);
  expect(state).toMatchObject({
    documentFocused: true,
    focusedRole: "option",
    focusedText: label,
    expanded: "true",
    optionCount: count,
  });
  expect(state.activeDescendant).toBe(state.focusedId);
  expect(
    await reader.evaluate(() => ({
      position: document.activeElement.getAttribute("aria-posinset"),
      size: document.activeElement.getAttribute("aria-setsize"),
    })),
  ).toEqual({ position: String(position), size: String(count) });
  expectOptionSpeech(optionSpeech, label, position, count);
  const selectionSpeech = await pressObservedKey(reader, "Enter", {
    target: state.focusedId,
    pass: false,
  });
  expect(await reader.evaluate(comboState)).toMatchObject({
    ...collapsedEmpty,
    inputValue: label,
    selectValue: value,
  });
  expectValueSpeech(selectionSpeech, label);
  await expectReturnSpeaksValue(label);
}

async function expectAriaDisabledEntry() {
  await openVariant("aria-disabled");
  const speech = await reader.press("Tab");
  expect(await reader.evaluate(comboState)).toMatchObject(collapsedEmpty);
  expect(
    await reader.evaluate(() =>
      document.querySelector('[role="combobox"]').getAttribute("aria-disabled"),
    ),
  ).toBe("true");
  expectComboSpeech(speech, { disabled: true });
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
    errorHidden: document.querySelector("#combo-error-region").hidden,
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
  test("[CX-N00] Reader delivers trusted typing and arrow keys to a plain input", async () => {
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
  test("[CX-N00-tab] Native Tab and Shift+Tab reach a plain anchor and button", async () => {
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
      "after-combo-box",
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
   * Expected: the Tab capture names the fruit combo box and its collapsed
   * state.
   * Source: https://designsystem.digital.gov/components/combo-box/accessibility-tests/
   */
  test("[CX-N01] Tab announces the label, combo box role and collapsed state", async () => {
    await openVariant("default");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(comboState)).toMatchObject({
      ...collapsedEmpty,
      focusedRole: "combobox",
    });
    expectComboSpeech(speech, { expanded: false });
  });

  /**
   * Scenario: filter to Kiwifruit, then pass ArrowDown and ArrowUp through
   * the reader. The shipped widget moves DOM focus into the option, unlike
   * the APG example, which keeps it on the input.
   * Expected: ArrowDown names the actual option and its position; ArrowUp
   * returns focus to the collapsed input.
   */
  test("[CX-N03] ArrowDown announces the actual option and ArrowUp returns to the input", async () => {
    await openVariant("default");
    await reader.press("Tab");
    await typeText("kiwi");
    expect(await reader.evaluate(comboState)).toMatchObject({
      focusedId: "fruit",
      expanded: "true",
      optionCount: 1,
    });
    const speech = await pressObservedKey(reader, "ArrowDown", {
      target: "fruit",
    });
    const state = await reader.evaluate(comboState);
    expect(state).toMatchObject({
      documentFocused: true,
      focusedRole: "option",
      focusedText: "Kiwifruit",
      expanded: "true",
      optionCount: 1,
    });
    expect(state.activeDescendant).toBe(state.focusedId);
    expectOptionSpeech(speech, "Kiwifruit", 1, 1);
    await pressObservedKey(reader, "ArrowUp", { target: state.focusedId });
    expect(await reader.evaluate(comboState)).toMatchObject({
      documentFocused: true,
      focusedId: "fruit",
      focusedRole: "combobox",
      expanded: "false",
      listHidden: true,
    });
  });

  /**
   * Scenario: type a query, move into its option and press Enter.
   * Expected: the option commits, the list collapses, focus returns to the
   * input, the Enter capture speaks the value and a return visit repeats it.
   */
  test("[CX-N04] Enter on an option announces the committed value", async () => {
    await openVariant("default");
    await reader.press("Tab");
    await typeText("kiwi");
    await reader.passNextKey();
    await reader.press("ArrowDown");
    const optionId = await reader.evaluate(() => document.activeElement.id);
    expect(
      await reader.evaluate(() => document.activeElement.getAttribute("role")),
    ).toBe("option");
    const speech = await pressObservedKey(reader, "Enter", {
      target: optionId,
      pass: false,
    });
    expect(await reader.evaluate(comboState)).toMatchObject({
      ...collapsedEmpty,
      inputValue: "Kiwifruit",
      selectValue: "kiwifruit",
    });
    expectValueSpeech(speech, "Kiwifruit");
    await expectReturnSpeaksValue("Kiwifruit");
  });
});

describe("preset configuration", () => {
  /**
   * Scenario: Tab into a combo box preset to Blackberry by the Twig
   * default_value and the enhancement's preset handling.
   * Expected: the Tab capture names the Blackberry value with the label,
   * role and collapsed state, and the input and select agree.
   */
  test("[CX-N02] Tab announces the preset value while collapsed", async () => {
    await openVariant("preset");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(comboState)).toMatchObject({
      ...collapsedEmpty,
      inputValue: "Blackberry",
      selectValue: "blackberry",
    });
    expectComboSpeech(speech, { value: "Blackberry", expanded: false });
  });

  /**
   * Scenario: Tab to the clear button, press Enter, then return to the input.
   * A reader may consume Enter and run the native button action, so the
   * trusted click is observed instead of a keydown.
   * Expected: the named button empties input and select, and the return
   * visit no longer speaks Blackberry.
   */
  test("[CX-N08] The clear button is announced and activating it empties the value", async () => {
    await openVariant("preset");
    await reader.press("Tab");
    const buttonSpeech = await reader.press("Tab");
    await expectClearButtonFocused(buttonSpeech);
    expectClearButtonSpeech(buttonSpeech);
    await reader.evaluate(() => {
      window.comboClearClicks = [];
      document.querySelector(".usa-combo-box__clear-input").addEventListener(
        "click",
        (event) =>
          window.comboClearClicks.push({
            trusted: event.isTrusted,
            currentTarget: event.currentTarget.className,
          }),
        { capture: true },
      );
    });
    await reader.press("Enter");
    expect(await reader.evaluate(() => window.comboClearClicks)).toEqual([
      { trusted: true, currentTarget: "usa-combo-box__clear-input" },
    ]);
    expect(await reader.evaluate(comboState)).toMatchObject(collapsedEmpty);
    await reader.press("Shift+Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "before-combo-box",
    );
    const speech = await reader.press("Tab");
    expectComboSpeech(speech, { expanded: false });
    expect(normalize(speech.join(" "))).not.toContain("blackberry");
  });
});

describe("aria-disabled variant", () => {
  test("[CX-N05] Tab announces the combo box as unavailable", async () => {
    await expectAriaDisabledEntry();
  });

  /**
   * Scenario: after the unavailable entry, send a trusted key to the input.
   * Expected: text, selection and popup state stay unchanged. Speech alone
   * saying "unavailable" is not enough.
   */
  test(
    "[CX-N05] Typing a letter leaves the aria-disabled combo box unchanged",
    { tags: ["CX-ARIA-DISABLED"] },
    async () => {
      await expectAriaDisabledEntry();
      await pressObservedKey(reader, "a", { target: "fruit", pass: false });
      expect(await reader.evaluate(comboState)).toMatchObject(collapsedEmpty);
    },
  );

  /**
   * Scenario: after the unavailable entry, pass a trusted ArrowDown through
   * the reader to the input.
   * Expected: the keydown reaches the input, and the list stays collapsed with
   * the input and select still empty.
   */
  test(
    "[CX-N05] ArrowDown leaves the aria-disabled combo box collapsed",
    { tags: ["CX-ARIA-DISABLED"] },
    async () => {
      await expectAriaDisabledEntry();
      await pressObservedKey(reader, "ArrowDown", { target: "fruit" });
      expect(await reader.evaluate(comboState)).toMatchObject(collapsedEmpty);
    },
  );
});

describe("consumer validation example", () => {
  /**
   * Scenario: open the consumer validation example, which marks the select
   * required and describes it with the hint before enhancement, and Tab into
   * the empty combo box.
   * Expected: the input is focused and required, and the Tab capture speaks
   * the required state and the hint.
   */
  test(
    "[CX-N07] Tab announces the required state and the hint",
    { tags: ["CX-HINT-RELATION-MISSING"] },
    async () => {
      await openVariant("validation");
      const speech = await reader.press("Tab");
      expect(await reader.evaluate(comboState)).toMatchObject({
        documentFocused: true,
        focusedId: "fruit",
        inputValue: "",
        selectValue: "",
      });
      await expectAfter(
        reader,
        speech,
        "the combo box input to be required",
        async () =>
          expect(
            await reader.evaluate(
              () => document.querySelector('[role="combobox"]').required,
            ),
            "Combo box input must be required",
          ).toBe(true),
      );
      expectComboSpeech(speech, { description: hint });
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
  test("[CX-N06] Returning after an empty submission announces the correction", async () => {
    await submitEmptyValidation();
    const state = await reader.evaluate(validationState);
    expect(state).toMatchObject({
      focus: "fruit",
      invalid: "true",
      errorHidden: false,
      selected: "",
    });
    expect(state.describedBy).toContain("combo-error");
    await reader.press("Shift+Tab");
    expect(await reader.evaluate(() => document.activeElement.id)).toBe(
      "before-combo-box",
    );
    const speech = await reader.press("Tab");
    expectComboSpeech(speech, { description: correction });
    expect(
      normalize(speech.join(" ")),
      `Speech: ${JSON.stringify(speech)}`,
    ).toMatch(/\binvalid(?: data| entry)?\b/);
  });

  /**
   * Scenario: submit empty, type and commit Apple, pass the clear button to
   * Continue, then Shift+Tab back through the clear button to the input.
   * Expected: the return capture speaks Apple and no obsolete invalid state
   * or correction.
   */
  test(
    "[CX-N06-recovery] A corrected value drops the obsolete error speech",
    async () => {
      await submitEmptyValidation();
      expect((await reader.evaluate(validationState)).invalid).toBe("true");
      await typeText("apple");
      await pressObservedKey(reader, "Enter", { target: "fruit", pass: false });
      expect(await reader.evaluate(comboState)).toMatchObject({
        documentFocused: true,
        focusedId: "fruit",
        inputValue: "Apple",
        selectValue: "apple",
        expanded: "false",
      });
      const state = await reader.evaluate(validationState);
      expect(state).toMatchObject({ invalid: null, errorHidden: true });
      expect(state.describedBy).not.toContain("combo-error");
      await expectClearButtonFocused(await reader.press("Tab"));
      await reader.press("Tab");
      expect(
        await reader.evaluate(() => document.activeElement.textContent.trim()),
      ).toBe("Continue");
      await expectClearButtonFocused(await reader.press("Shift+Tab"));
      const speech = await reader.press("Shift+Tab");
      expect(await reader.evaluate(() => document.activeElement.id)).toBe(
        "fruit",
      );
      expectComboSpeech(speech, { value: "Apple", expanded: false });
      expect(normalize(speech.join(" "))).not.toMatch(/\binvalid\b/);
      expect(normalize(speech.join(" "))).not.toContain(normalize(correction));
    },
    validationTestTimeout,
  );
});

describe("consumer hint example", () => {
  /**
   * Scenario: open the consumer hint example, whose hint is attached to the
   * select before enhancement, and Tab into the collapsed combo box.
   * Expected: the Tab capture speaks the hint and the input keeps
   * aria-describedby="combo-hint".
   */
  test(
    "[CX-N09] Tab announces the hint attached before enhancement",
    { tags: ["CX-HINT-RELATION-MISSING"] },
    async () => {
      await openVariant("hint");
      const speech = await reader.press("Tab");
      expect(await reader.evaluate(comboState)).toMatchObject({
        documentFocused: true,
        focusedId: "fruit",
        expanded: "false",
      });
      expectComboSpeech(speech, { description: hint });
      expect(
        await reader.evaluate(() =>
          document
            .querySelector('[role="combobox"]')
            .getAttribute("aria-describedby"),
        ),
      ).toBe("combo-hint");
    },
  );
});

describe("custom filter configuration", () => {
  test("[CX-N10] Typing st, ArrowDown and Enter announce Starfruit as option 1 of 2 and then as the value", async () => {
    await expectFilteredChoiceSpoken("custom-filter", {
      query: "st",
      label: "Starfruit",
      value: "starfruit",
      count: 2,
      position: 1,
    });
  });
});

describe("diacritics configuration", () => {
  test("[CX-N10] Typing a, ArrowDown and Enter announce Açaí as option 1 of 43 and then as the value", async () => {
    await expectFilteredChoiceSpoken("diacritics", {
      query: "a",
      label: "Açaí",
      value: "acai",
      count: 43,
      position: 1,
    });
  });
});
