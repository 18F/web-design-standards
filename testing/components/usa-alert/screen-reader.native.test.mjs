import { describe, expect, test } from "vitest";
import {
  formAlerts,
  probeHeadingAlert,
  startFixtureServer,
} from "#components/usa-alert/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { speaksName, speechThroughText } from "#support/native/speech.mjs";
import { expectLinkAnnounced } from "#support/native/link-walk.mjs";
import { storyLink } from "#components/usa-alert/alerts.mjs";
import {
  announcesMessage,
  awaitsInteraction,
  linkLabels,
  readsInOrder,
  spokenHeadingLevels,
} from "#components/usa-alert/speech.mjs";

// NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280
// by 900. Safari reaches links through the driver's Option+Tab.

/**
 * Screen reader cursor steps from a start point to the text after a
 * heading: an alert group, the heading and the text, with two steps spare.
 */
const maximumSteps = 5;

/** The opening words of every story's text, before its link. */
const storyText = "Lorem ipsum dolor sit amet";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-alert",
});

// Serialized into the browser: no references outside the function. A field
// is named by its label, a link or button by its text.
const focusState = () => {
  const active = document.activeElement;
  return {
    documentFocused: document.hasFocus(),
    focused: (active.labels?.[0] ?? active).textContent
      .replace(/\s+/g, " ")
      .trim(),
    submissions: window.alertSubmissions ?? [],
  };
};

/**
 * Presses Tab from the before-control once per entry of `labels`, expecting
 * focus on each label in turn, and returns the last press's speech.
 */
async function tabThrough(labels) {
  const trace = [];
  let speech = [];
  for (const label of labels) {
    speech = await reader.press("Tab");
    trace.push((await reader.evaluate(focusState)).focused);
    if (trace.at(-1) !== label) break;
  }
  await expectAfter(reader, speech, `focus on "${labels.at(-1)}"`, () =>
    expect(trace, "Focused controls").toEqual(labels),
  );
  return speech;
}

/**
 * Moves the screen reader cursor from where it is until a step reads
 * `text`, or `maximumSteps` pass, entering an alert group once if the
 * screen reader presents one.
 */
const readToText = (text, inside) =>
  readUntil(reader, (steps) => speechThroughText(steps, text), {
    limit: maximumSteps,
    awaits: (steps) => awaitsInteraction(steps, inside),
  });

/**
 * Reads from the before-control to `text` and expects the heading `title`,
 * spoken with heading level 4, to come before it. The failure context names
 * the last cursor action and where the screen reader stopped; the messages
 * keep every step.
 */
async function expectHeadingBeforeText(title, text) {
  const reading = await readToText(text, [title, text]);
  const heading = speechThroughText(reading.steps, title);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to read "${title}" as a level 4 heading, then "${text}"`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${text}". ${steps}`,
      ).toBe(true);
      expect(
        heading.reached,
        `The screen reader must read "${title}". ${steps}`,
      ).toBe(true);
      expect(
        spokenHeadingLevels(heading.step, title),
        `Heading levels spoken for "${title}". ${steps}`,
      ).toEqual([4]);
      expect(
        readsInOrder(reading.phrases, [title, text]),
        `The screen reader must read "${title}" before "${text}". ${steps}`,
      ).toBe(true);
    },
  );
}

// One Tab's speech names the link and calls it a link.
const expectLinkSpeech = (speech, label) =>
  expectLinkAnnounced(reader, speech, label, { labels: linkLabels });

/**
 * Presses Enter on the focused button and returns its speech, expecting
 * focus to stay on `label` and the submissions to become `submissions`.
 * NVDA browse mode does not pass Enter through as a key: it runs the
 * button's default action, which the browser delivers as a click. A native
 * button in Safari with VoiceOver also turns Enter into a click. The form
 * and the probe insert their message synchronously in that click, so it
 * falls inside the key's own capture, which ends once speech has been quiet
 * for about a second.
 */
async function pressEnterOn(label, submissions) {
  const speech = await reader.press("Enter");
  await expectAfter(
    reader,
    speech,
    `focus to stay on "${label}" after the submit`,
    async () =>
      expect(
        await reader.evaluate(focusState),
        "Focus and submissions",
      ).toEqual({ documentFocused: true, focused: label, submissions }),
  );
  return speech;
}

/**
 * Tabs from the before-control past the field to Submit, presses Enter and
 * expects the reader to announce the alert `message`, by its heading and its
 * text, while focus stays on Submit.
 */
async function expectSubmitAnnounces(message, submissions) {
  await tabThrough(["Full name", "Submit"]);
  const speech = await pressEnterOn("Submit", submissions);
  await expectAfter(
    reader,
    speech,
    `the screen reader to announce "${message.title}" and its text`,
    () =>
      expect(
        announcesMessage(speech, message),
        `The screen reader must announce "${message.title}" and "${message.text}"`,
      ).toBe(true),
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary HTML heading, link, alert,
 * status update and alert with a heading without USWDS, so a failure on a
 * story or the form can be attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control to the
   * probe's paragraph.
   * Expected: the screen reader reads "Probe heading" as a level 4 heading
   * before "Probe text".
   */
  test(
    "[AL-N00] A plain level 4 heading is read with its level before the text",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectHeadingBeforeText("Probe heading", "Probe text");
    },
  );

  /**
   * Scenario: Tab from the before-control to "probe link", capturing the
   * speech.
   * Expected: the screen reader names "probe link" and calls it a link.
   */
  test(
    "[AL-N00] A plain link announces its name and link role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectLinkSpeech(await tabThrough(["probe link"]), "probe link");
    },
  );

  /**
   * Scenario: Tab from the before-control to "Show probe alert" and press
   * Enter, which inserts an element with the alert role without moving
   * focus.
   * Expected: the screen reader speaks "Probe alert text".
   */
  test(
    "[AL-N00] A plain inserted alert is announced while focus stays on its button",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabThrough(["probe link", "Show probe alert"]);
      const speech = await pressEnterOn("Show probe alert", []);
      await expectAfter(
        reader,
        speech,
        'the screen reader to announce "Probe alert text"',
        () =>
          expect(
            speaksName(speech, "Probe alert text"),
            'The screen reader must announce "Probe alert text"',
          ).toBe(true),
      );
    },
  );

  /**
   * Scenario: Tab from the before-control to "Show probe status" and press
   * Enter, which writes text into an empty status region without moving
   * focus.
   * Expected: the screen reader speaks "Probe status text".
   */
  test(
    "[AL-N00] A plain status update is announced while focus stays on its button",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabThrough(["probe link", "Show probe alert", "Show probe status"]);
      const speech = await pressEnterOn("Show probe status", []);
      await expectAfter(
        reader,
        speech,
        'the screen reader to announce "Probe status text"',
        () =>
          expect(
            speaksName(speech, "Probe status text"),
            'The screen reader must announce "Probe status text"',
          ).toBe(true),
      );
    },
  );

  /**
   * NVDA speaks an inserted alert's description, which leaves out its
   * heading (`AL-NVDA-ALERT-HEADING`).
   * Scenario: Tab from the before-control to "Show probe heading alert" and
   * press Enter, which appends an element with the alert role holding a
   * level 4 heading and a paragraph, as the form appends its error alert,
   * without moving focus.
   * Expected: the screen reader speaks "Probe alert heading" and "Probe
   * alert body".
   */
  test(
    "[AL-N00] A plain inserted alert holding a heading announces both while focus stays on its button",
    { tags: ["prerequisite", "AL-NVDA-ALERT-HEADING"] },
    async () => {
      await openProbe();
      await tabThrough([
        "probe link",
        "Show probe alert",
        "Show probe status",
        "Show probe heading alert",
      ]);
      const speech = await pressEnterOn("Show probe heading alert", []);
      await expectAfter(
        reader,
        speech,
        `the screen reader to announce "${probeHeadingAlert.title}" and its text`,
        () =>
          expect(
            announcesMessage(speech, probeHeadingAlert),
            `The screen reader must announce "${probeHeadingAlert.title}" and "${probeHeadingAlert.text}"`,
          ).toBe(true),
      );
    },
  );
});

describe("error variant", () => {
  test("[AL-N01] The cursor reads the heading at level 4, then the alert's text", async () => {
    await open("error");
    await expectHeadingBeforeText("Error status", storyText);
  });

  test("[AL-N02] Tab to the alert's link announces its name and link role", async () => {
    await open("error");
    await expectLinkSpeech(await tabThrough([storyLink]), storyLink);
  });
});

describe("consumer form example", () => {
  /**
   * NVDA speaks an inserted alert's description, which leaves out its
   * heading, on the plain probe too (`AL-NVDA-ALERT-HEADING`).
   * Scenario: with the field empty, Tab from the before-control past the
   * field to Submit and press Enter.
   * Expected: the form records one failed submit, focus stays on Submit,
   * and the screen reader announces the error alert's heading and text.
   */
  test(
    "[AL-N03] An empty submit announces the error alert's heading and text",
    { tags: ["AL-NVDA-ALERT-HEADING"] },
    async () => {
      await open("form");
      await expectSubmitAnnounces(formAlerts.error, ["error"]);
    },
  );

  /**
   * Scenario: put a name in the field, then Tab from the before-control
   * past the field to Submit and press Enter.
   * Expected: the form records one successful submit, focus stays on
   * Submit, and the screen reader announces the success alert's heading and
   * text from the status region.
   */
  test("[AL-N04] A successful submit announces the success message from the status region", async () => {
    await open("form");
    await reader.evaluate(() => {
      document.getElementById("full-name").value = "Ada Lovelace";
    });
    await expectSubmitAnnounces(formAlerts.success, ["success"]);
  });
});
