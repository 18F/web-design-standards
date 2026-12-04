import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-step-indicator/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import {
  examples,
  expectedHeading,
} from "#components/usa-step-indicator/steps.mjs";
import {
  awaitsInteraction,
  expectCurrentStepAnnounced,
  expectHeadingSpoken,
  expectListAnnounced,
  expectStatusAnnounced,
  expectStepTextSpoken,
  walkSpeech,
} from "#components/usa-step-indicator/speech.mjs";

/**
 * Screen reader cursor steps from the before-control to the after-control of
 * the default story: five labels, each status word possibly as its own
 * item, the list's entry, the heading's four parts, with room for a group to
 * enter and blank steps.
 */
const maximumSteps = 24;

/** The plain HTML probe's steps and heading. */
const probe = {
  steps: [
    { label: "Probe first step", status: "complete" },
    { label: "Probe current step", status: "current" },
    { label: "Probe last step", status: "incomplete" },
  ],
  heading: "Step 2 of 3 Probe heading",
};

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-step-indicator",
});

/**
 * Moves the screen reader cursor from the before-control until it reaches
 * the after-control or `maximumSteps` pass. The step indicator has nothing
 * focusable, so only the screen reader's own cursor reaches it. Each step
 * keeps the speech from the one cursor action that produced it. When
 * VoiceOver presents the list as a group, the cursor enters it.
 */
async function readIndicator(firstLabel) {
  await reader.beginBrowse();
  const walk = [];
  let interacted = false;
  for (let step = 0; step < maximumSteps; step += 1) {
    walk.push(await reader.next());
    if (!interacted && awaitsInteraction(walk, firstLabel)) {
      interacted = true;
      walk.push(await reader.interact());
    }
    if (walkSpeech(walk).ended) break;
  }
  return walk;
}

/**
 * Where focus is and what the status region says. Serialized into the
 * browser.
 */
const formState = () => ({
  documentFocused: document.hasFocus(),
  focused: document.activeElement.id || document.activeElement.tagName,
  status: document.getElementById("step-status").textContent,
});

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces a plain ordered list, a plain list item
 * with aria-current="true" and a plain level-4 heading, so a failure on the
 * story can be told apart from the screen reader's own phrasing.
 * Scenario: on a bare page without USWDS, the screen reader cursor moves
 * from the before-control through an ordered list of three steps, the
 * second marked current, and a level-4 heading.
 * Expected: the screen reader announces the list with its item count, the
 * marked step as current and the heading with its level.
 */
describe("plain HTML probe", { tags: ["prerequisite"] }, () => {
  /**
   * Scenario: the screen reader cursor reads the probe list's three steps.
   * Expected: it reads each step's text in order and speaks the word
   * current with the second step and with no other.
   */
  test("[SI-N00] A plain list item with aria-current is announced as current", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    const walk = await readIndicator(probe.steps[0].label);
    await expectAfter(
      reader,
      walk.at(-1),
      "the screen reader cursor to announce Probe current step as current",
      () => expectCurrentStepAnnounced(walk, probe.steps),
    );
  });

  /**
   * Scenario: the screen reader cursor reads the probe list, which keeps
   * its numbers.
   * Expected: it announces a list of three items.
   */
  test("[SI-N00] A plain ordered list is announced as a list of three items", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    const walk = await readIndicator(probe.steps[0].label);
    await expectAfter(
      reader,
      walk.at(-1),
      "the screen reader cursor to announce a list of 3 items",
      () => expectListAnnounced(walk, probe.steps),
    );
  });

  /**
   * Scenario: the screen reader cursor reads past the probe list to its
   * heading.
   * Expected: it speaks a level-4 heading role and the heading text.
   */
  test("[SI-N00] A plain level-4 heading is announced with its level and text", async () => {
    await reader.open(`${server.url}/native-prerequisite`);
    const walk = await readIndicator(probe.steps[0].label);
    await expectAfter(
      reader,
      walk.at(-1),
      `the screen reader cursor to read "${probe.heading}" as a level-4 heading`,
      () => expectHeadingSpoken(walk, probe.heading),
    );
  });
});

describe("default variant", () => {
  const { steps } = examples.default;

  /**
   * usa-step-indicator.twig leaves only template whitespace before each
   * hidden status, and that space is dropped, so NVDA and VoiceOver read
   * "Personal informationcompleted".
   * Scenario: the screen reader cursor moves from the before-control through
   * the default story's five steps.
   * Expected: it reads Personal information completed, Household status
   * completed, Supporting documents, Signature not completed and Review and
   * submit not completed, in that order, each status a word apart from its
   * label.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/usa-step-indicator.twig
   */
  test(
    "[SI-N01] The screen reader cursor reads each step label with its completed state",
    { tags: ["SI-STATUS-SPACE-MISSING"] },
    async () => {
      await open("default");
      const walk = await readIndicator(steps[0].label);
      await expectAfter(
        reader,
        walk.at(-1),
        "the screen reader cursor to read each step label with its state",
        () => expectStepTextSpoken(walk, steps),
      );
    },
  );

  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the default story's five steps.
   * Expected: it speaks the word current with Supporting documents and with
   * no other step.
   */
  test("[SI-N02] The screen reader cursor announces only the current step as current", async () => {
    await open("default");
    const walk = await readIndicator(steps[0].label);
    await expectAfter(
      reader,
      walk.at(-1),
      "the screen reader cursor to announce Supporting documents as current",
      () => expectCurrentStepAnnounced(walk, steps),
    );
  });

  /**
   * _usa-step-indicator.scss makes the heading a flex row, and NVDA reads its
   * counter and text with no space between them, as "of 5Supporting
   * documents".
   * Scenario: the screen reader cursor moves past the default story's steps
   * to its heading.
   * Expected: it speaks a level-4 heading role and reads Step 3 of 5
   * Supporting documents, each word apart.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-N03] The screen reader cursor reads the heading with its level and the current step",
    { tags: ["SI-HEADING-SPACE-MISSING"] },
    async () => {
      await open("default");
      const walk = await readIndicator(steps[0].label);
      await expectAfter(
        reader,
        walk.at(-1),
        `the screen reader cursor to read "${expectedHeading("default")}" as a level-4 heading`,
        () => expectHeadingSpoken(walk, expectedHeading("default")),
      );
    },
  );

  /**
   * _usa-step-indicator.scss gives the segment list list-style none, and
   * WebKit drops the list role from a list that shows no markers.
   * Scenario: the screen reader cursor moves from the before-control through
   * the default story's segment list.
   * Expected: it announces a list of 5 items.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/styles/_usa-step-indicator.scss
   */
  test(
    "[SI-N05] The screen reader cursor announces the steps as a list of 5 items",
    { tags: ["SI-VOICEOVER-UNSTYLED-LIST"] },
    async () => {
      await open("default");
      const walk = await readIndicator(steps[0].label);
      await expectAfter(
        reader,
        walk.at(-1),
        "the screen reader cursor to announce a list of 5 items",
        () => expectListAnnounced(walk, steps),
      );
    },
  );
});

describe("consumer multi-step form example", () => {
  /**
   * Scenario: Tab from the before-control to Continue, then press Enter.
   * Expected: focus stays on Continue, the status region reads Step 4 of 5:
   * Signature and the screen reader announces it. The indicator's heading is
   * not a live region, so only the status region speaks without focus.
   */
  test("[SI-N04] Enter on Continue announces the new step without moving focus", async () => {
    await open("multi-step-form");
    const tab = await reader.press("Tab");
    await expectAfter(reader, tab, "focus on Continue", async () =>
      expect(await reader.evaluate(formState), "Form state").toEqual({
        documentFocused: true,
        focused: "step-continue",
        status: "",
      }),
    );
    const speech = await reader.press("Enter");
    await expectAfter(
      reader,
      speech,
      'the screen reader to announce "Step 4 of 5: Signature"',
      async () => {
        expect(await reader.evaluate(formState), "Form state").toEqual({
          documentFocused: true,
          focused: "step-continue",
          status: "Step 4 of 5: Signature",
        });
        expectStatusAnnounced(speech, "Step 4 of 5: Signature");
      },
    );
  });
});
