import { describe, expect, test } from "vitest";
import {
  startFixtureServer,
  statusPages,
} from "#components/usa-pagination/fixture.mjs";
import { layouts } from "#components/usa-pagination/pagination.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  announcesListWithItems,
  normalize,
  speaksName,
} from "#support/native/speech.mjs";
import { pressToFocus } from "#support/native/tab-walk.mjs";
import {
  announcesLandmark,
  awaitsInteraction,
  ellipsisItem,
  listReading,
  speechUntilControl,
  spokenControlRole,
  spokenCurrentState,
  spokenPageMessages,
} from "#components/usa-pagination/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900, so every story shows its arrows. Safari reaches links through the
// driver's Option+Tab.

/**
 * Screen reader cursor steps from a start point to the first control: a
 * landmark, a list and the control, with one step spare.
 */
const maximumSteps = 4;

/**
 * Screen reader cursor steps from a start point through a whole list to its
 * next arrow: a landmark, a list, nine items and two more steps for each of
 * the two ellipsis items, which VoiceOver reads as a group, its glyph and
 * the group's end, with one step spare.
 */
const listSteps = 16;

/**
 * In CI, VoiceOver took about three minutes to walk a list to its next
 * arrow, which reached the native project's 180 second test timeout.
 */
const wholeListTimeout = 300000;

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-pagination",
});

/** The links and buttons in main, the before-control among them. */
const controlSelector = "main a, main button";

/**
 * The focused element's index among the controls matching `selector`, not
 * counting the before-control, and its name. Serialized into the browser:
 * no references outside the function.
 */
const focusedControl = (selector) => {
  const controls = [...document.querySelectorAll(selector)].filter(
    (control) => !control.id.startsWith("before-"),
  );
  const active = document.activeElement;
  return {
    index: controls.indexOf(active),
    label: (active.getAttribute("aria-label") ?? active.textContent).trim(),
  };
};

/**
 * Presses Tab from the before-control until focus reaches control `index` of
 * the page, named `label`, and returns the last press's speech.
 */
const tabToControl = (index, label) =>
  pressToFocus(
    reader,
    index + 1,
    { index, label },
    {
      focused: focusedControl,
      selector: controlSelector,
      target: `control ${index + 1}, "${label}"`,
    },
  );

/**
 * Moves the screen reader cursor from where it is until a step reads the
 * control `label`, or `limit` steps pass, entering a VoiceOver landmark or
 * list group once when it stops on one.
 */
const readToControl = (label, limit = maximumSteps) =>
  readUntil(reader, (steps) => speechUntilControl(steps, label), {
    limit,
    awaits: awaitsInteraction,
  });

/**
 * Reads from the before-control to the first control and expects the
 * landmark `name`, a list of `count` items and the control `label` with the
 * role `role`. The failure context names the last cursor action and where
 * the screen reader stopped; the messages keep every step.
 */
async function expectLandmarkEntry({ name, count, label, role }) {
  const reading = await readToControl(label);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" navigation landmark, a list of ${count} items and "${label}" as a ${role}`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesLandmark(reading.phrases, name),
        `The screen reader must name the "${name}" navigation landmark. ${steps}`,
      ).toBe(true);
      expect(
        announcesListWithItems(reading.phrases, count),
        `The screen reader must announce a list of ${count} items. ${steps}`,
      ).toBe(true);
      expect(spokenControlRole(reading.steps.at(-1), label), steps).toEqual([
        role,
      ]);
    },
  );
}

/**
 * The items of the `variant` story's list in order, as the screen reader
 * cursor reads them: each control's name, as normalized words, and
 * `ellipsisItem` for each ellipsis item.
 */
const itemsInOrder = (variant) =>
  layouts[variant][0].items.map(({ kind, label }) =>
    kind === "overflow" ? ellipsisItem : normalize(label),
  );

/**
 * Reads from the before-control through the `variant` story's list to its
 * next arrow and expects every item read in list order, each ellipsis item
 * as one item of its own between the controls around it, and no link,
 * button, click or image role spoken by a step that names no control.
 */
async function expectEllipsisItems(variant) {
  const reading = await readToControl("Next page", listSteps);
  const { items, strays } = listReading(reading.steps);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    "the screen reader to read each ellipsis item in its place in the list, not as a control or image",
    () => {
      expect(
        reading.reached,
        `The screen reader must read "Next page". ${steps}`,
      ).toBe(true);
      expect(items, `Items read. ${steps}`).toEqual(itemsInOrder(variant));
      expect(strays, `Roles spoken without a control. ${steps}`).toEqual([]);
    },
  );
}

/**
 * One Tab's speech names the control and speaks its role, and its current
 * state when `current`.
 */
async function expectControlSpeech(speech, label, role, { current } = {}) {
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${label}" as a ${current ? "current " : ""}${role}`,
    () => {
      expect(
        speaksName(speech, label),
        `The screen reader must name "${label}" as whole words`,
      ).toBe(true);
      expect(spokenControlRole(speech, label)).toEqual([role]);
      if (current)
        expect(spokenCurrentState(speech, label)).toEqual(["current"]);
    },
  );
}

/**
 * Press `key` on the focused control and prove it activated exactly that
 * control with one trusted click. NVDA browse mode does not pass Enter or
 * Space through as keys: it runs the button's default action, which the
 * browser delivers as a trusted click. A native button in Safari with
 * VoiceOver also turns Enter or Space into a trusted click, so one probe
 * fits both readers. The consumer writes its message synchronously in the
 * click handler, so it falls inside the key's own capture, which ends once
 * speech has been quiet for about a second.
 */
async function pressObservedActivation(key, label) {
  await reader.evaluate(() => {
    window.trustedClicks = [];
    document.addEventListener(
      "click",
      (event) => {
        const control = event.target.closest("button");
        if (control)
          window.trustedClicks.push({
            label: (
              control.getAttribute("aria-label") ?? control.textContent
            ).trim(),
            trusted: event.isTrusted,
          });
      },
      { capture: true },
    );
  });
  const speech = await reader.press(key);
  expect(await reader.evaluate(() => window.trustedClicks), "Clicks").toEqual([
    { label, trusted: true },
  ]);
  return speech;
}

/**
 * Scenario: on the consumer status example, Tab to control `index`, named
 * `label`, then press `key`.
 * Expected: the key activates that control with one trusted click, focus
 * moves to `focus` and the screen reader speaks the consumer's status
 * message "Page 11 of 24" once.
 */
async function expectKeyAnnouncesPage({ index, label, key, focus }) {
  await tabToControl(index, label);
  const speech = await pressObservedActivation(key, label);
  expect(
    await reader.evaluate(focusedControl, controlSelector),
    "Focused control",
  ).toMatchObject({ label: focus });
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "Page 11 of ${statusPages}" after ${key} on "${label}"`,
    () =>
      expect(spokenPageMessages(speech), "Page messages").toEqual([
        `page 11 of ${statusPages}`,
      ]),
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML navigation list, a link
 * named by aria-label with aria-current and a status message without USWDS,
 * so a failure on a story can be attributed to USWDS or to the screen
 * reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's navigation landmark to its first link.
   * Expected: the screen reader names the "Reader probe" navigation
   * landmark, announces a list of three items and reads "Probe page 1" as a
   * link.
   */
  test(
    "[PG-N00] A plain navigation list announces its landmark, a list of three items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLandmarkEntry({
        name: "Reader probe",
        count: 3,
        label: "Probe page 1",
        role: "link",
      });
    },
  );

  /**
   * Scenario: Tab from the before-control to "Probe page 2", whose
   * aria-label extends its text "2" and which has aria-current="page",
   * capturing the speech.
   * Expected: the screen reader names "Probe page 2", calls it a link and
   * speaks its current state.
   */
  test(
    "[PG-N00] A plain link with aria-current announces its name, link role and current state",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectControlSpeech(
        await tabToControl(1, "Probe page 2"),
        "Probe page 2",
        "link",
        { current: true },
      );
    },
  );

  /**
   * Scenario: Tab from the before-control to the "Update probe" button and
   * press Enter, which writes "Probe updated" into a status region.
   * Expected: the key activates the button with one trusted click and the
   * screen reader speaks "Probe updated".
   */
  test(
    "[PG-N00] A plain status message is announced after Enter on a button",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabToControl(3, "Update probe");
      const speech = await pressObservedActivation("Enter", "Update probe");
      await expectAfter(
        reader,
        speech,
        'the screen reader to announce "Probe updated"',
        () =>
          expect(
            speaksName(speech, "Probe updated"),
            'The screen reader must name "Probe updated" as whole words',
          ).toBe(true),
      );
    },
  );
});

describe("default variant", () => {
  test("[PG-N01] The first control announces the navigation landmark, a list of nine items and its role", async () => {
    await open("default");
    await expectLandmarkEntry({
      name: "Pagination",
      count: 9,
      label: "Previous page",
      role: "link",
    });
  });

  test("[PG-N01] Tab to the last page announces its full name and a link role", async () => {
    await open("default");
    await expectControlSpeech(
      await tabToControl(5, "Last page, page 24"),
      "Last page, page 24",
      "link",
    );
  });

  test("[PG-N02] The current page announces its name, link role and current state", async () => {
    await open("default");
    await expectControlSpeech(
      await tabToControl(3, "Page 10"),
      "Page 10",
      "link",
      { current: true },
    );
  });

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the list to the next arrow, past the ellipsis items after page 1 and
   * after page 11, each named "ellipsis indicating non-visible pages" and
   * showing "…".
   * Expected: the screen reader reads every item in list order, each
   * ellipsis item by its name or glyph as one item of its own between the
   * pages around it, and never as a link, button or image.
   */
  test(
    "[PG-N04] Browse navigation announces each ellipsis item in list order and never as a control or image",
    { timeout: wholeListTimeout },
    async () => {
      await open("default");
      await expectEllipsisItems("default");
    },
  );
});

describe("unbounded variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the list to the next arrow, past the ellipsis items after page 1 and
   * after page 12, the second standing for pages after the last one shown.
   * Expected: the screen reader reads every item in list order, each
   * ellipsis item by its name or glyph as one item of its own between the
   * controls around it, and never as a link, button or image.
   */
  test(
    "[PG-N04] Browse navigation announces each ellipsis item in list order and never as a control or image",
    { timeout: wholeListTimeout },
    async () => {
      await open("unbounded");
      await expectEllipsisItems("unbounded");
    },
  );
});

describe("buttons variant", () => {
  test("[PG-N01] Tab to a page announces its name and a button role", async () => {
    await open("buttons");
    await expectControlSpeech(
      await tabToControl(1, "Page 1"),
      "Page 1",
      "button",
    );
  });

  test("[PG-N02] The current page announces its name, button role and current state", async () => {
    await open("buttons");
    await expectControlSpeech(
      await tabToControl(3, "Page 10"),
      "Page 10",
      "button",
      { current: true },
    );
  });
});

describe("consumer status example", () => {
  /**
   * The consumer focuses the chosen page and writes the status in one click
   * handler, which VoiceOver announced in three hosted runs of four
   * (`PG-VOICEOVER-STATUS-SILENT`).
   * Scenario: on the consumer status example, Tab to "Page 11" and press
   * Enter.
   * Expected: one trusted click activates it, focus moves to the new "Page
   * 11" and the screen reader speaks "Page 11 of 24" once.
   */
  test(
    "[PG-N03] Enter on a page announces the new page and moves focus to it",
    { tags: ["PG-VOICEOVER-STATUS-SILENT"] },
    async () => {
      await open("status");
      await expectKeyAnnouncesPage({
        index: 4,
        label: "Page 11",
        key: "Enter",
        focus: "Page 11",
      });
    },
  );

  /**
   * The consumer focuses the swapped arrow and writes the status in one
   * click handler, which VoiceOver spoke after in no hosted run of four
   * (`PG-VOICEOVER-STATUS-SILENT`).
   * Scenario: on the consumer status example, Tab to "Next page" and press
   * Space.
   * Expected: one trusted click activates it, focus stays on the swapped
   * "Next page" and the screen reader speaks "Page 11 of 24" once.
   */
  test(
    "[PG-N03] Space on the next arrow announces the new page and keeps focus on the arrow",
    { tags: ["PG-VOICEOVER-STATUS-SILENT"] },
    async () => {
      await open("status");
      await expectKeyAnnouncesPage({
        index: 6,
        label: "Next page",
        key: "Space",
        focus: "Next page",
      });
    },
  );
});
