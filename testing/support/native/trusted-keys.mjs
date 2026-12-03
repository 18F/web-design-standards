// Proof that a key a screen reader passed or pressed reached the page as one
// trusted keydown, on the element that had focus.
import { expect } from "vitest";

// Runs in the page: records keydowns of the named `keys` from now on,
// replacing any earlier recorder, and returns the focused element's id. Only
// the named keys are recorded: before each captured command Guidepup's NVDA
// capture presses Control to stop speech, and that key reaches the page too.
// Serialized into the browser: no references outside the function.
const startKeydownRecorder = (keys) => {
  window.keydownRecords = [];
  document.removeEventListener("keydown", window.keydownRecorder, {
    capture: true,
  });
  window.keydownRecorder = (event) => {
    if (keys.includes(event.key))
      window.keydownRecords.push({
        key: event.key,
        target: event.target.id,
        trusted: event.isTrusted,
      });
  };
  document.addEventListener("keydown", window.keydownRecorder, {
    capture: true,
  });
  return document.activeElement.id;
};

// Starts recording keydowns of `keys` on `reader`'s page and returns the id
// of the focused element.
export const recordKeydowns = (reader, keys) =>
  reader.evaluate(startKeydownRecorder, keys);

// Exactly one keydown of `key` was recorded since recordKeydowns, trusted,
// on the element with the id `target`.
export async function expectTrustedKeydown(reader, { key, target }) {
  expect(await reader.evaluate(() => window.keydownRecords)).toEqual([
    { key, target, trusted: true },
  ]);
}

// Presses `key` on `reader` and proves one trusted keydown of it reached
// `target`, by default the element focused before the press. With `pass`, the
// default, the reader first passes the key through to the page. `keys` are the
// keys recorded, `key` alone by default. With `listenFor`, the press listens
// that many milliseconds. Returns the press's speech.
export async function pressObservedKey(
  reader,
  key,
  { target, keys = [key], pass = true, listenFor } = {},
) {
  const focused = await recordKeydowns(reader, keys);
  if (pass) await reader.passNextKey();
  const speech =
    listenFor === undefined
      ? await reader.press(key)
      : await reader.pressAndListen(key, listenFor);
  await expectTrustedKeydown(reader, { key, target: target ?? focused });
  return speech;
}

// The four arrow keys, for a control that any of them can move.
export const arrowKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
