import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";
import { validationTestTimeout } from "#support/native/driver.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  firstCheckboxSpeech,
  spokenState,
} from "#components/usa-checkbox/speech.mjs";
import { normalize, unavailable } from "#support/native/speech.mjs";

const tileDescription =
  "this is optional text that can be used to describe the label in more detail";

const focusedChecked = { focused: true, checked: true, indeterminate: false };
const focusedUnchecked = {
  focused: true,
  checked: false,
  indeterminate: false,
};
const focusedMixed = { focused: true, checked: false, indeterminate: true };

const checkboxState = (value) => {
  const checkbox = document.querySelector(`input[value="${value}"]`);
  return {
    focused: document.hasFocus() && document.activeElement === checkbox,
    checked: checkbox.checked,
    indeterminate: checkbox.indeterminate,
  };
};
const errorState = () => ({
  invalid: document
    .querySelector("#check-historical-douglass")
    .getAttribute("aria-invalid"),
  errorHidden: document.querySelector("#checkbox-error-region").hidden,
});

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-checkbox",
});

/**
 * Failure context: the command's speech, the speech its settle discarded and
 * the item under the VoiceOver cursor afterwards. After a silent settle,
 * Guidepup can repeat the previous phrase in either place.
 */
const heard = (speech) =>
  JSON.stringify({
    speech,
    settledBefore: reader.settledBefore(speech),
    cursorAfter: reader.cursorAfter(speech),
  });

/**
 * Name, optional description, optional unavailable status, role and the one
 * spoken state, all from the same command's speech.
 */
function expectCheckboxSpeech(
  speech,
  label,
  state,
  { description, disabled = false } = {},
) {
  const words = normalize(speech.join(" "));
  expect(words, heard(speech)).toContain(normalize(label));
  if (description) expect(words, heard(speech)).toContain(description);
  if (disabled) expect(words, heard(speech)).toMatch(unavailable);
  expect(words, heard(speech)).toMatch(/\bcheck\s*box\b/);
  expect(spokenState(speech, label), heard(speech)).toEqual([state]);
}

function expectSpokenState(speech, label, state) {
  expect(spokenState(speech, label), heard(speech)).toEqual([state]);
}

/**
 * Observe the existing two native Tabs without changing focus or the test's
 * required destination. Keep each command's speech paired with its DOM focus.
 */
async function traceTwoCheckboxTabs(testId) {
  const tabs = [];
  for (let tab = 1; tab <= 2; tab += 1) {
    const speech = await reader.press("Tab");
    const focus = await reader.evaluate(() => ({
      activeId: document.activeElement?.id || null,
      activeTag: document.activeElement?.tagName || null,
      documentFocused: document.hasFocus(),
    }));
    const observation = {
      tab,
      speech,
      ...focus,
    };
    tabs.push(observation);
    process.stderr.write(
      `[checkbox native focus] ${testId}: ${JSON.stringify(observation)}\n`,
    );
  }
  return tabs;
}
async function checkboxFocusTrace(tabs, state) {
  const context = {
    expectedFocusId: "check-historical-douglass",
    actualFocusId: tabs.at(-1)?.activeId,
    state,
    tabs,
  };
  if (!state.focused && reader.focusDiagnostics) {
    try {
      context.safari = await reader.focusDiagnostics();
    } catch (error) {
      context.safariDiagnosticsError = error.message;
    }
  }
  return JSON.stringify(context);
}

/**
 * Reader cursor navigation reaches legends and native disabled inputs that Tab
 * deliberately skips. Each phrase comes from the cursor action that produced it.
 */
async function readFirstCheckbox() {
  await reader.beginBrowse();
  const phrases = [];
  let enteredGroup = false;
  const steps = [];
  const record = (speech) => {
    steps.push(speech);
    phrases.push(...speech);
    const checkboxSpeech = firstCheckboxSpeech(steps);
    return checkboxSpeech
      ? {
          phrases,
          checkboxSpeech,
        }
      : undefined;
  };
  for (let step = 0; step < 6; step++) {
    const speech = await reader.next();
    const checkbox = record(speech);
    if (checkbox) return checkbox;
    const words = normalize(speech.join(" "));
    if (
      !enteredGroup &&
      !/\bcheck\s*box\b/.test(words) &&
      words.includes("select any historical figure") &&
      /\bgroup\b/.test(words)
    ) {
      enteredGroup = true;
      const checkboxOnEntry = record(await reader.interact());
      if (checkboxOnEntry) return checkboxOnEntry;
    }
  }
  expect.fail(
    `Reader cursor did not reach the checkbox: ${JSON.stringify(phrases)}`,
  );
}

async function expectLegendBeforeFirstCheckbox() {
  const { phrases, checkboxSpeech } = await readFirstCheckbox();
  const words = normalize(phrases.join(" "));
  expect(words, JSON.stringify(phrases)).toContain(
    "select any historical figure",
  );
  expect(words, JSON.stringify(phrases)).toMatch(/\bgroup(?:ing)?\b/);
  expect(
    words.indexOf("select any historical figure"),
    `the legend is spoken before "sojourner truth": ${JSON.stringify(phrases)}`,
  ).toBeLessThan(words.indexOf("sojourner truth"));
  expect(
    normalize(checkboxSpeech.join(" ")),
    JSON.stringify(checkboxSpeech),
  ).toMatch(/\bcheck\s*box\b/);
}

async function expectDisabledCheckboxReadInBrowseMode() {
  expect(
    await reader.evaluate(
      () => document.querySelector('input[value="sojourner-truth"]').disabled,
    ),
    "the Sojourner Truth checkbox is natively disabled",
  ).toBe(true);
  const { checkboxSpeech } = await readFirstCheckbox();
  const words = normalize(checkboxSpeech.join(" "));
  expect(words, JSON.stringify(checkboxSpeech)).toContain("sojourner truth");
  expect(words, JSON.stringify(checkboxSpeech)).toMatch(/\bcheck\s*box\b/);
  expect(words, JSON.stringify(checkboxSpeech)).toMatch(unavailable);
  expectSpokenState(checkboxSpeech, "Sojourner Truth", "checked");
  expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual({
    focused: false,
    checked: true,
    indeterminate: false,
  });
}

/** Tab through the validation fixture to Continue and submit it empty. */
async function submitEmptyValidationForm() {
  await openVariant("validation");
  const navigationSpeech = [];
  for (let step = 0; step < 4; step++) {
    navigationSpeech.push(await reader.press("Tab"));
  }
  expect(
    await reader.evaluate(() => document.activeElement.textContent.trim()),
    JSON.stringify(navigationSpeech),
  ).toBe("Continue");
  await reader.press("Enter");
}

describe("default variant", () => {
  test("[CB-N01] Tab announces the checked checkbox's name, role and state", async () => {
    await openVariant("default");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    expectCheckboxSpeech(speech, "Sojourner Truth", "checked");
  });

  test("[CB-N02] Tab announces the unchecked checkbox's name, role and state", async () => {
    await openVariant("default");
    await reader.press("Tab");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedUnchecked,
    );
    expectCheckboxSpeech(speech, "Frederick Douglass", "unchecked");
  });

  test("[CB-N03] Space checks an unchecked checkbox and announces checked", async () => {
    await openVariant("default");
    await reader.press("Tab");
    await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedUnchecked,
    );
    const speech = await reader.press("Space");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedChecked,
    );
    expectSpokenState(speech, "Frederick Douglass", "checked");
  });

  test("[CB-N04] Space unchecks a checked checkbox and announces unchecked", async () => {
    await openVariant("default");
    await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    const speech = await reader.press("Space");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedUnchecked,
    );
    expectSpokenState(speech, "Sojourner Truth", "unchecked");
  });

  /**
   * Scenario: with a screen reader running, Tab to the Frederick Douglass
   * checkbox in the default indeterminate fixture.
   * Expected: the input is focused and mixed, and the reader announces its
   * name, checkbox role and mixed state.
   */
  test(
    "[CB-N05] Tab announces the visually mixed checkbox as mixed",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async () => {
      await openVariant("indeterminate");
      await reader.press("Tab");
      const speech = await reader.press("Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedMixed);
      expectCheckboxSpeech(speech, "Frederick Douglass", "mixed");
    },
  );

  test("[CB-N06] Tab announces an aria-disabled checkbox as unavailable", async () => {
    await openVariant("aria-disabled");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    expectCheckboxSpeech(speech, "Sojourner Truth", "checked", {
      disabled: true,
    });
  });

  test("[CB-N07] Reading into the group announces its legend before the checkbox options", async () => {
    await openVariant("default");
    await expectLegendBeforeFirstCheckbox();
  });

  test("[CB-N08] Browse navigation announces a native disabled checkbox's name, role, state and unavailable status", async () => {
    await openVariant("disabled");
    await expectDisabledCheckboxReadInBrowseMode();
  });

  /**
   * Scenario: with a screen reader running, Tab to the mixed Frederick Douglass
   * checkbox in the default indeterminate fixture and press Space.
   * Expected: the reader first announces mixed, then the input becomes checked
   * and the reader announces checked.
   */
  test(
    "[CB-N12] Space activates a mixed checkbox and announces its resulting checked state",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async () => {
      await openVariant("indeterminate");
      await reader.press("Tab");
      const initialSpeech = await reader.press("Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedMixed);
      expectSpokenState(initialSpeech, "Frederick Douglass", "mixed");
      const speech = await reader.press("Space");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedChecked);
      expectSpokenState(speech, "Frederick Douglass", "checked");
    },
  );
});

describe("tile variant", () => {
  test("[CB-N01] Tab announces the checked checkbox's name, role and state", async () => {
    await openVariant("tile");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    expectCheckboxSpeech(speech, "Sojourner Truth", "checked", {
      description: tileDescription,
    });
  });

  test("[CB-N02] Tab announces the unchecked checkbox's name, role and state", async () => {
    await openVariant("tile");
    await reader.press("Tab");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedUnchecked,
    );
    expectCheckboxSpeech(speech, "Frederick Douglass", "unchecked");
  });

  test("[CB-N03] Space checks an unchecked checkbox and announces checked", async () => {
    await openVariant("tile");
    await reader.press("Tab");
    await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedUnchecked,
    );
    const speech = await reader.press("Space");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedChecked,
    );
    expectSpokenState(speech, "Frederick Douglass", "checked");
  });

  test("[CB-N04] Space unchecks a checked checkbox and announces unchecked", async () => {
    await openVariant("tile");
    await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    const speech = await reader.press("Space");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedUnchecked,
    );
    expectSpokenState(speech, "Sojourner Truth", "unchecked");
  });

  /**
   * Scenario: with a screen reader running, Tab to the Frederick Douglass
   * checkbox in the tile indeterminate fixture.
   * Expected: the input is focused and mixed, and the reader announces its
   * name, checkbox role and mixed state.
   */
  test(
    "[CB-N05] Tab announces the visually mixed checkbox as mixed",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async () => {
      await openVariant("indeterminate-tile");
      await reader.press("Tab");
      const speech = await reader.press("Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedMixed);
      expectCheckboxSpeech(speech, "Frederick Douglass", "mixed");
    },
  );

  test("[CB-N06] Tab announces an aria-disabled checkbox as unavailable", async () => {
    await openVariant("aria-disabled-tile");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "sojourner-truth")).toEqual(
      focusedChecked,
    );
    expectCheckboxSpeech(speech, "Sojourner Truth", "checked", {
      disabled: true,
    });
  });

  test("[CB-N07] Reading into the group announces its legend before the checkbox options", async () => {
    await openVariant("tile");
    await expectLegendBeforeFirstCheckbox();
  });

  test("[CB-N08] Browse navigation announces a native disabled checkbox's name, role, state and unavailable status", async () => {
    await openVariant("disabled-tile");
    await expectDisabledCheckboxReadInBrowseMode();
  });

  /**
   * Scenario: with a screen reader running, Tab to the mixed Frederick Douglass
   * checkbox in the tile indeterminate fixture and press Space.
   * Expected: the reader first announces mixed, then the input becomes checked
   * and the reader announces checked.
   */
  test(
    "[CB-N12] Space activates a mixed checkbox and announces its resulting checked state",
    { tags: ["CB-MIXED-STATE-MISSING"] },
    async () => {
      await openVariant("indeterminate-tile");
      await reader.press("Tab");
      const initialSpeech = await reader.press("Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedMixed);
      expectSpokenState(initialSpeech, "Frederick Douglass", "mixed");
      const speech = await reader.press("Space");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedChecked);
      expectSpokenState(speech, "Frederick Douglass", "checked");
    },
  );
});

describe("consumer hint example", () => {
  test("[CB-N09] Reading a checkbox announces its associated hint without losing the label", async () => {
    await openVariant("hint");
    await reader.press("Tab");
    const speech = await reader.press("Tab");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedUnchecked,
    );
    expectCheckboxSpeech(speech, "Frederick Douglass", "unchecked", {
      description: "select frederick douglass to continue",
    });
  });
});

describe("consumer validation example", () => {
  test(
    "[CB-N10] Returning to an invalid checkbox announces the application's associated error and correction",
    async () => {
      await submitEmptyValidationForm();
      expect(await reader.evaluate(errorState)).toEqual({
        invalid: "true",
        errorHidden: false,
      });
      await reader.press("Tab");
      const speech = await reader.press("Shift+Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedUnchecked);
      const words = normalize(speech.join(" "));
      expect(words, JSON.stringify(speech)).toContain("frederick douglass");
      expect(words, JSON.stringify(speech)).toMatch(
        /\b(?:invalid|invalid entry)\b/,
      );
      expect(words, JSON.stringify(speech)).toContain(
        "select frederick douglass before continuing",
      );
    },
    validationTestTimeout,
  );

  /**
   * The invalid-return test keeps its historical identifier. The suffix gives
   * the separate recovery behavior a stable, distinct result identifier.
   */
  test(
    "[CB-N10-recovery] Correcting an invalid checkbox clears its error and obsolete spoken description",
    async () => {
      await submitEmptyValidationForm();
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedUnchecked);
      expect(await reader.evaluate(errorState)).toEqual({
        invalid: "true",
        errorHidden: false,
      });
      const corrected = await reader.press("Space");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedChecked);
      expectSpokenState(corrected, "Frederick Douglass", "checked");
      expect(await reader.evaluate(errorState)).toEqual({
        invalid: null,
        errorHidden: true,
      });
      await reader.press("Tab");
      const recovered = await reader.press("Shift+Tab");
      expect(
        await reader.evaluate(checkboxState, "frederick-douglass"),
      ).toEqual(focusedChecked);
      const recoveredWords = normalize(recovered.join(" "));
      expect(recoveredWords, JSON.stringify(recovered)).toContain(
        "frederick douglass",
      );
      expect(recoveredWords, JSON.stringify(recovered)).not.toMatch(
        /\binvalid\b/,
      );
      expect(recoveredWords, JSON.stringify(recovered)).toContain(
        "select frederick douglass to continue",
      );
      expect(recoveredWords, JSON.stringify(recovered)).not.toContain(
        "before continuing",
      );
    },
    validationTestTimeout,
  );

  test("[CB-N11] A required checkbox announces its required state and instructions", async () => {
    await openVariant("validation");
    const tabs = await traceTwoCheckboxTabs("CB-N11");
    const speech = tabs[1].speech;
    await expectAfter(
      reader,
      speech,
      "the Frederick Douglass checkbox to be required",
      async () =>
        expect(
          await reader.evaluate(
            () => document.querySelector("#check-historical-douglass").required,
          ),
          "checkbox.required",
        ).toBe(true),
    );
    const state = await reader.evaluate(checkboxState, "frederick-douglass");
    expect(state, await checkboxFocusTrace(tabs, state)).toEqual(
      focusedUnchecked,
    );
    const words = normalize(speech.join(" "));
    expect(words, JSON.stringify(speech)).toContain("frederick douglass");
    expect(words, JSON.stringify(speech)).toMatch(/\brequired\b/);
    expect(words, JSON.stringify(speech)).toContain(
      "select frederick douglass to continue",
    );
  });
});

describe("consumer asynchronous status example", () => {
  test("[CB-N13] An asynchronous selection status is announced without moving focus", async () => {
    await openVariant("status");
    const tabs = await traceTwoCheckboxTabs("CB-N13");
    expect(
      await reader.evaluate(
        () => document.querySelector("#checkbox-status").textContent,
      ),
    ).toBe("");
    const state = await reader.evaluate(checkboxState, "frederick-douglass");
    expect(state, await checkboxFocusTrace(tabs, state)).toEqual(
      focusedUnchecked,
    );
    const speech = await reader.press("Space");
    expect(await reader.evaluate(checkboxState, "frederick-douglass")).toEqual(
      focusedChecked,
    );
    expect(
      await reader.evaluate(
        () => document.querySelector("#checkbox-status").textContent,
      ),
    ).toBe("Selection saved: Frederick Douglass selected.");
    expect(normalize(speech.join(" ")), JSON.stringify(speech)).toMatch(
      /\bselection saved[,:.]?\s+frederick douglass selected\b/,
    );
  });
});
