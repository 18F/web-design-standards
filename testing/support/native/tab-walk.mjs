// Screen reader Tab walks. A test presses Tab, or Shift+Tab, to put focus on
// a control and reads the speech of the press that reached it.
import { expect } from "vitest";
import { expectAfter } from "./failure-context.mjs";

// Presses `key`, Tab by default, `presses` times from where focus is, reads
// the focused element after each press with `focused`, a function serialized
// into the browser and given `selector`, and expects the last reading to
// match `focus`. The check runs before anything reads that speech, with the
// last press's failure context: the failure names the `target` the presses
// were to reach, "link 2, "Probe second"" for one, and prints the focus
// trace, every press's speech and reading. Returns the last press's speech.
export async function pressToFocus(
  reader,
  presses,
  focus,
  { key = "Tab", focused, selector, target },
) {
  const trace = [];
  for (let press = 0; press < presses; press += 1) {
    const speech = await reader.press(key);
    trace.push({ speech, ...(await reader.evaluate(focused, selector)) });
  }
  const { speech } = trace.at(-1);
  await expectAfter(reader, speech, `focus on ${target}`, () =>
    expect(trace.at(-1), `Focus trace: ${JSON.stringify(trace)}`).toMatchObject(
      focus,
    ),
  );
  return speech;
}

// Presses Tab from where focus is until the focused element's label, as
// `focusState` reads it, is `label`, or `limit` presses pass, and returns
// the press's speech. `focusState`, a function serialized into the browser,
// returns `documentFocused`, whether the page has focus, and `focused`, the
// label of the element that has it. Each press first expects the page to
// keep focus, with that press's failure context and every press's speech
// and reading so far; a walk that never reaches `label` fails with them all.
export async function tabToLabel(reader, label, { limit, focusState }) {
  const trace = [];
  for (let tabs = 0; tabs < limit; tabs += 1) {
    const speech = await reader.press("Tab");
    const { documentFocused, focused } = await reader.evaluate(focusState);
    trace.push({ speech, focused, documentFocused });
    await expectAfter(
      reader,
      speech,
      `the page to keep focus while Tabbing to "${label}"`,
      () =>
        expect(documentFocused, `Tabs so far: ${JSON.stringify(trace)}`).toBe(
          true,
        ),
    );
    if (focused === label) return speech;
  }
  return expect.fail(`Tab did not reach ${label}: ${JSON.stringify(trace)}`);
}

// Whether the element that has focus matches the CSS `selector`, and its
// tag and class names. Serialized into the browser: no references outside
// the function.
const focusedMatch = (selector) => ({
  reached: document.activeElement.matches(selector),
  active: `${document.activeElement.tagName} ${document.activeElement.className}`,
});

// Presses Tab from where focus is until the focused element matches the CSS
// `selector`, or `limit` presses pass, and returns the press's speech. A
// walk that never reaches it fails with every press's speech and focus.
export async function tabToSelector(reader, selector, { limit }) {
  const trace = [];
  for (let press = 0; press < limit; press += 1) {
    const speech = await reader.press("Tab");
    const focus = await reader.evaluate(focusedMatch, selector);
    trace.push({ speech, ...focus });
    if (focus.reached) return speech;
  }
  return expect.fail(`Tab did not reach ${selector}: ${JSON.stringify(trace)}`);
}
