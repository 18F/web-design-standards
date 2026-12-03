// Screen reader walks to a link, given the page's link selector and labels.
import { expect } from "vitest";
import { readUntil } from "./cursor-walk.mjs";
import { expectAfter } from "./failure-context.mjs";
import { speaksName, speechThroughLink, spokenRoleOfLink } from "./speech.mjs";
import { pressToFocus } from "./tab-walk.mjs";

// The position of the focused element among the elements matching the CSS
// `selector`, and its text. Serialized into the browser: no references
// outside the function.
const focusedLink = (selector) => ({
  index: [...document.querySelectorAll(selector)].indexOf(
    document.activeElement,
  ),
  label: document.activeElement.textContent.trim(),
});

// Presses Tab from where focus is until `reader` focuses link `index` of the
// links matching the CSS `selector`, labelled `label`, and returns the last
// press's speech. DOM focus is checked before anything reads that speech,
// with the last press's failure context, as pressToFocus does. `focused`, a
// function serialized into the browser and given `selector`, returns the
// focused link's index and label, for links whose label is not their text.
export const tabToLink = (
  reader,
  index,
  label,
  { selector, focused = focusedLink },
) =>
  pressToFocus(
    reader,
    index + 1,
    { index, label },
    { focused, selector, target: `link ${index + 1}, "${label}"` },
  );

// Presses Tab from where focus is once per label in `labels`, expecting each
// press to focus the next of the links matching the CSS `selector`, and
// checks that each press's speech names that link and calls it a link. DOM
// focus is asserted before the speech of the same press, with that press's
// failure context and the focus trace, every press's speech and reading so
// far. `pageLabels` and `roles` are as spokenRoleOfLink takes them, every
// link label on the page and the roles read, the link role alone by
// default; `focused` is as tabToLink takes it, and `focus` names further
// properties each press's reading must have, such as `documentFocused:
// true` for a reading that also tells whether the page has focus.
export async function expectEachTabAnnouncesLink(
  reader,
  labels,
  { selector, pageLabels, roles, focused = focusedLink, focus = {} },
) {
  const trace = [];
  for (const [index, label] of labels.entries()) {
    const speech = await reader.press("Tab");
    const reading = await reader.evaluate(focused, selector);
    trace.push({ speech, ...reading });
    await expectAfter(
      reader,
      speech,
      `Tab ${index + 1} to focus "${label}" and announce it as a link`,
      () => {
        expect(
          reading,
          `Focused link after Tab ${index + 1}. Focus trace: ${JSON.stringify(trace)}`,
        ).toMatchObject({ index, label, ...focus });
        expect(
          speaksName(speech, label),
          `Speech must name "${label}" as whole words`,
        ).toBe(true);
        expect(
          spokenRoleOfLink(speech, label, pageLabels, roles),
          "Spoken link role",
        ).toEqual(["link"]);
      },
    );
  }
}

// The speech of one Tab or cursor step, `speech`, names the link `label` as
// whole words and calls it a link, with that step's failure context. `labels`
// are every link label on the page, as spokenRoleOfLink takes them, so a
// step that also names another link gives no role.
export async function expectLinkAnnounced(reader, speech, label, { labels }) {
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${label}" as a link`,
    () => {
      expect(
        speaksName(speech, label),
        `Speech must name "${label}" as whole words`,
      ).toBe(true);
      expect(
        spokenRoleOfLink(speech, label, labels),
        "Spoken link role",
      ).toEqual(["link"]);
    },
  );
}

// Moves the screen reader cursor from where it is until a step reads the
// link `label`, or `limit` steps pass, and returns speechThroughLink's
// reading of the steps along with the `steps` themselves, as readUntil
// does; `awaits` and `interactions` are as it takes them. `labels` are as
// speechThroughLink takes them.
export const readToLink = (
  reader,
  label,
  { labels, limit, awaits, interactions },
) =>
  readUntil(reader, (steps) => speechThroughLink(steps, label, labels), {
    limit,
    awaits,
    interactions,
  });
