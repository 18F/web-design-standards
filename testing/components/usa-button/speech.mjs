import { createControlSpeech } from "#support/native/speech.mjs";

/**
 * The demo's disabled and aria-disabled buttons are labelled with the very
 * word a reader uses for their state, so the native tests relabel them first.
 */
export const disabledLabel = "Save draft";
export const ariaDisabledLabel = "Send report";

/**
 * Every demo label a reader could run into, once the native tests relabel.
 * "Default" and "Focus" are ambiguous: readers also speak those words on
 * their own ("focus mode").
 */
export const { expectControlSpeech, speechNaming } = createControlSpeech({
  labels: [
    "Default",
    "Hover",
    "Active",
    "Focus",
    "Unstyled button",
    disabledLabel,
    ariaDisabledLabel,
  ],
  ambiguous: ["Default", "Focus"],
});
