import { normalize } from "#support/native/speech.mjs";

/**
 * The label and hint both contain "slider", so they are removed before the
 * role word is read.
 */
const labelAndHint = ["range slider", "move the slider to change the value"];

/** NVDA and VoiceOver both say "slider". */
const sliderRole = /\bslider\b/;

export function hasSliderRole(speech) {
  const words = labelAndHint.reduce(
    (remaining, text) => remaining.replaceAll(text, " "),
    normalize(speech.join(" ")),
  );
  return sliderRole.test(words);
}

/**
 * The aria-valuetext USWDS builds in packages/usa-range, "<value> of 100",
 * with the documented unit and preposition options, in the order spoken. A
 * bare number does not count: it is the value without USWDS's text.
 */
const valueText = /\b\d+(?: percent)? (?:of|de) 100\b/g;

export const spokenValueTexts = (speech) =>
  normalize(speech.join(" ")).match(valueText) ?? [];
