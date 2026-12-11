import { normalize, speaksName, unavailable } from "#support/native/speech.mjs";

/**
 * NVDA says "button" for a file input; VoiceOver says "button" or "file upload
 * button".
 */
const buttonRole = /\bbutton\b/;

/**
 * What one Tab's speech says about the file input `field`: its visible label,
 * a button role, its hint and an unavailable status. The drop instructions
 * the input is named after today never count as the label or the hint.
 */
export function spokenFileInput(speech, field) {
  const words = normalize(speech.join(" "));
  return {
    label: speaksName(speech, field.label),
    button: buttonRole.test(words),
    hint: field.hint ? speaksName(speech, field.hint) : false,
    unavailable: unavailable.test(words),
  };
}
