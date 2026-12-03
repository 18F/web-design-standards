import { describe, expect, test } from "vitest";
import {
  awaitsInteraction,
  expectCurrentStepAnnounced,
  expectHeadingSpoken,
  expectListAnnounced,
  expectStatusAnnounced,
  expectStepTextSpoken,
  walkSpeech,
} from "#components/usa-step-indicator/speech.mjs";
import { examples } from "#components/usa-step-indicator/steps.mjs";

const { steps } = examples.default;

/**
 * A walk through the default story in NVDA's browse mode phrasing with
 * every word apart: each entry is the phrases of one cursor action, one
 * line per step, with the state before the label. It is not a recorded
 * walk. The hosted run's is `nvdaHosted`.
 */
const nvda = [
  ["list  with 5 items", "Personal information completed"],
  ["Household status completed"],
  ["current", "Supporting documents"],
  ["Signature not completed"],
  ["Review and submit not completed"],
  ["out of list", "heading  level 4", "Step 3 of 5 Supporting documents"],
  ["After step indicators  button"],
];

/**
 * The same walk with every word apart, read item by item in VoiceOver's
 * phrasing: the list a group to enter, each status word and each part of
 * the heading its own item, and the state after the label. It is not a
 * recorded walk. The hosted run's is `voiceOverHosted`.
 */
const voiceOver = [
  ["list 5 items"],
  ["Personal information"],
  ["completed"],
  ["Household status"],
  ["completed"],
  ["Supporting documents, current"],
  ["Signature"],
  ["not completed"],
  ["Review and submit"],
  ["not completed"],
  ["end of list"],
  ["Step, heading level 4"],
  ["3, heading level 4"],
  ["of 5, heading level 4"],
  ["Supporting documents, heading level 4"],
  ["After step indicators, button"],
];

/**
 * The walk NVDA spoke through the default story on the hosted Windows
 * runner, blank cursor action included: each status runs into its label
 * (SI-STATUS-SPACE-MISSING) and the heading's count into its text
 * (SI-HEADING-SPACE-MISSING).
 */
const nvdaHosted = [
  ["list, with 5 items, Personal informationcompleted"],
  [],
  ["Household statuscompleted"],
  ["current, Supporting documents"],
  ["Signaturenot completed"],
  ["Review and submitnot completed"],
  ["out of list, heading, level 4, Step, 3, of 5Supporting documents"],
  ["button, After step indicators"],
];

/**
 * The walk VoiceOver spoke through the default story on the hosted macOS
 * runner: each status runs into its label (SI-STATUS-SPACE-MISSING) and no
 * list is announced (SI-VOICEOVER-UNSTYLED-LIST).
 */
const voiceOverHosted = [
  ["Personal informationcompleted"],
  ["Household statuscompleted"],
  ["Supporting documents current item"],
  ["Signaturenot completed"],
  ["Review and submitnot completed"],
  ["heading level 4 Step 3 of 5 Supporting documents 4 items"],
  ["After step indicators button"],
];

/** `walk` with the cursor action at `index` replaced by `actions`. */
const replaced = (walk, index, ...actions) =>
  walk.toSpliced(index, 1, ...actions);

/**
 * Scenario: walks that reach the after-control, stop short of it or start
 * at the before-control.
 * Expected: the walk ends only at the after-control, its words stop there and
 * the sentinel names never count as spoken step text. Only a list role
 * spoken before the first label asks the cursor to enter the list.
 */
describe("walk boundaries", { tags: ["control"] }, () => {
  test("[SI-N01] A walk to the after-control passes the walk end check", () => {
    const { ended, words } = walkSpeech(nvda);
    expect(ended).toBe(true);
    expect(words).toBe(
      "list with 5 items personal information completed household status completed current supporting documents signature not completed review and submit not completed out of list heading level 4 step 3 of 5 supporting documents",
    );
  });

  test("[SI-N01] A walk cut short fails the walk end check", () => {
    expect(walkSpeech(nvda.slice(0, 3)).ended).toBe(false);
  });

  test("[SI-N01] A walk that starts on the before-control passes the walk end check", () => {
    expect(
      walkSpeech([["Before step indicators, button"], ...nvda]).words,
    ).toMatch(/^_ button list with 5 items/);
  });

  test("[SI-N01] A VoiceOver list group passes the list entry check", () => {
    expect(
      awaitsInteraction(voiceOver.slice(0, 1), "Personal information"),
    ).toBe(true);
  });

  test("[SI-N01] A list role spoken with the first step fails the list entry check", () => {
    expect(awaitsInteraction(nvda.slice(0, 1), "Personal information")).toBe(
      false,
    );
  });

  test("[SI-N01] A walk past the first label fails the list entry check", () => {
    expect(
      awaitsInteraction(
        [...voiceOver.slice(0, 2), ["list 5 items"]],
        "Personal information",
      ),
    ).toBe(false);
  });

  test("[SI-N01] The before-control fails the list entry check", () => {
    expect(
      awaitsInteraction(
        [["Before step indicators, button"]],
        "Personal information",
      ),
    ).toBe(false);
  });
});

/**
 * Scenario: walks through the default story's steps, with and without each
 * step's status words, in and out of order, and the hosted runs' walks, which
 * run each status into its label.
 * Expected: only a walk that reads every label in order, each completed and
 * not completed step with its status a word apart and the current step with
 * neither, passes. Words inside a longer word and the sentinel names never
 * count.
 */
describe("step text", { tags: ["control"] }, () => {
  test("[SI-N01] The NVDA walk passes the step text check", () => {
    expect(() => expectStepTextSpoken(nvda, steps)).not.toThrow();
  });

  test("[SI-N01] The VoiceOver walk passes the step text check", () => {
    expect(() => expectStepTextSpoken(voiceOver, steps)).not.toThrow();
  });

  test("[SI-N01] The hosted NVDA walk, each status run into its label, fails the step text check", () => {
    expect(() => expectStepTextSpoken(nvdaHosted, steps)).toThrow(
      "Speech must read every step in order",
    );
  });

  test("[SI-N01] The hosted VoiceOver walk, each status run into its label, fails the step text check", () => {
    expect(() => expectStepTextSpoken(voiceOverHosted, steps)).toThrow(
      "Speech must read every step in order",
    );
  });

  test("[SI-N01] Empty speech fails the step text check", () => {
    expect(() => expectStepTextSpoken([], steps)).toThrow(
      "Speech must not be empty",
    );
  });

  test("[SI-N01] Speech with only the sentinel names fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken(
        [["Before step indicators"], ["After step indicators"]],
        steps,
      ),
    ).toThrow("Speech must not be empty");
  });

  test("[SI-N01] A completed step read without its status fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken(
        replaced(nvda, 0, ["list  with 5 items", "Personal information"]),
        steps,
      ),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N01] A walk with its steps out of order fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken([nvda[1], nvda[0], ...nvda.slice(2)], steps),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N01] A label inside a longer word fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken(
        replaced(nvda, 3, ["Signatures not completed"]),
        steps,
      ),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N01] A walk that stops before the last step fails the step text check", () => {
    expect(() => expectStepTextSpoken(nvda.slice(0, 4), steps)).toThrow(
      "Speech must read every step in order",
    );
  });

  test("[SI-N01] A current step read as not completed fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken(
        replaced(nvda, 2, ["current", "Supporting documents not completed"]),
        steps,
      ),
    ).toThrow("The current step must be spoken without a status word");
  });

  test("[SI-N01] A current step read as completed fails the step text check", () => {
    expect(() =>
      expectStepTextSpoken(
        replaced(voiceOver, 5, ["Supporting documents"], ["completed"]),
        steps,
      ),
    ).toThrow("The current step must be spoken without a status word");
  });
});

/** The plain HTML probe's steps, as the native prerequisite reads them. */
const probe = [
  { label: "Probe first step", status: "complete" },
  { label: "Probe current step", status: "current" },
  { label: "Probe last step", status: "incomplete" },
];

/**
 * Scenario: walks through the default story and the plain HTML probe, with
 * the word current spoken before or after a step, with another step, alone or
 * not at all, and the hosted runs' walks, which run each status into its
 * label.
 * Expected: the word belongs to the step its cursor action reads, or to the
 * step before when spoken alone. Only a walk that reads every step's label
 * and status in order, run together or not, and gives the word to the
 * current step and to no other passes. Label text never supplies it.
 */
describe("current step", { tags: ["control"] }, () => {
  test("[SI-N02] The NVDA walk passes the current step check", () => {
    expect(() => expectCurrentStepAnnounced(nvda, steps)).not.toThrow();
  });

  test("[SI-N02] The VoiceOver walk passes the current step check", () => {
    expect(() => expectCurrentStepAnnounced(voiceOver, steps)).not.toThrow();
  });

  test("[SI-N02] The hosted NVDA walk, each status run into its label, passes the current step check", () => {
    expect(() => expectCurrentStepAnnounced(nvdaHosted, steps)).not.toThrow();
  });

  test("[SI-N02] The hosted VoiceOver walk, each status run into its label, passes the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(voiceOverHosted, steps),
    ).not.toThrow();
  });

  test("[SI-N02] A run-together completed step without its status fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(nvdaHosted, 0, ["list, with 5 items, Personal information"]),
        steps,
      ),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N02] A run-together step with another step's status fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(voiceOverHosted, 3, ["Signaturecompleted"]),
        steps,
      ),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N02] A status run into a longer word fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(voiceOverHosted, 1, ["Household statuscompletedness"]),
        steps,
      ),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N02] The hosted VoiceOver walk without the word current fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(voiceOverHosted, 2, ["Supporting documents item"]),
        steps,
      ),
    ).toThrow("Current state words for Supporting documents");
  });

  test("[SI-N02] The word current as its own item after the step passes the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(voiceOver, 5, ["Supporting documents"], ["current"]),
        steps,
      ),
    ).not.toThrow();
  });

  test("[SI-N02] A walk without the word current fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(nvda, 2, ["Supporting documents"]),
        steps,
      ),
    ).toThrow("Current state words for Supporting documents");
  });

  test("[SI-N02] The word current spoken with the next step fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(
          nvda,
          2,
          ["Supporting documents"],
          ["current", "Signature not completed"],
        ),
        steps,
      ),
    ).toThrow("Current state words for Supporting documents");
  });

  test("[SI-N02] The word current spoken with another step as well fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(voiceOver, 4, ["completed, current"]),
        steps,
      ),
    ).toThrow("Current state words for another step");
  });

  test("[SI-N02] The word current between two steps in one action fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        [
          nvda[0],
          ["Household status completed", "current", "Supporting documents"],
          ...nvda.slice(3),
        ],
        steps,
      ),
    ).toThrow("Current state words for Supporting documents");
  });

  test("[SI-N02] The word current after the list fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        replaced(nvda, 5, ["out of list", "current", "heading level 4"]),
        steps,
      ),
    ).toThrow("Current state words for another step");
  });

  test("[SI-N02] A walk that skips a step fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(nvda.toSpliced(1, 1), steps),
    ).toThrow("Speech must read every step in order");
  });

  test("[SI-N02] The probe with the word current before its step passes the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        [
          ["list  with 3 items", "Probe first step completed"],
          ["current", "Probe current step"],
          ["Probe last step not completed"],
        ],
        probe,
      ),
    ).not.toThrow();
  });

  test("[SI-N02] The word current only in the probe's label fails the current step check", () => {
    expect(() =>
      expectCurrentStepAnnounced(
        [
          ["list  with 3 items", "Probe first step completed"],
          ["Probe current step"],
          ["Probe last step not completed"],
        ],
        probe,
      ),
    ).toThrow("Current state words for Probe current step");
  });
});

/**
 * Scenario: walks that read the heading as one line or part by part, with
 * other heading levels, no role or other text, and the hosted runs' walks.
 * Expected: only a level-4 heading role, no other level, and the heading's
 * text read as one phrase once the role words are set aside, pass.
 */
describe("heading", { tags: ["control"] }, () => {
  const heading = "Step 3 of 5 Supporting documents";

  test("[SI-N03] The NVDA walk passes the heading check", () => {
    expect(() => expectHeadingSpoken(nvda, heading)).not.toThrow();
  });

  test("[SI-N03] The VoiceOver walk read part by part passes the heading check", () => {
    expect(() => expectHeadingSpoken(voiceOver, heading)).not.toThrow();
  });

  test("[SI-N03] The hosted VoiceOver walk passes the heading check", () => {
    expect(() => expectHeadingSpoken(voiceOverHosted, heading)).not.toThrow();
  });

  test("[SI-N03] The hosted NVDA walk, its count run into its text, fails the heading check", () => {
    expect(() => expectHeadingSpoken(nvdaHosted, heading)).toThrow(
      "Speech must read the heading text",
    );
  });

  test("[SI-N03] A level-2 heading fails the heading check", () => {
    expect(() =>
      expectHeadingSpoken(
        replaced(nvda, 5, ["out of list", "heading level 2", heading]),
        heading,
      ),
    ).toThrow("Heading levels spoken");
  });

  test("[SI-N03] A heading part spoken at another level fails the heading check", () => {
    expect(() =>
      expectHeadingSpoken(
        replaced(voiceOver, 12, ["3, heading level 3"]),
        heading,
      ),
    ).toThrow("Other heading levels spoken");
  });

  test("[SI-N03] Heading text without a heading role fails the heading check", () => {
    expect(() =>
      expectHeadingSpoken(replaced(nvda, 5, ["out of list", heading]), heading),
    ).toThrow("Heading levels spoken");
  });

  test("[SI-N03] A heading with another step number fails the heading check", () => {
    expect(() =>
      expectHeadingSpoken(
        replaced(nvda, 5, [
          "out of list",
          "heading level 4",
          "Step 2 of 5 Supporting documents",
        ]),
        heading,
      ),
    ).toThrow("Speech must read the heading text");
  });

  test("[SI-N03] A heading that skips its hidden lead-in fails the heading check", () => {
    expect(() =>
      expectHeadingSpoken(voiceOver.toSpliced(11, 1), heading),
    ).toThrow("Speech must read the heading text");
  });
});

/**
 * Scenario: walks through the default story and the plain HTML probe that
 * announce a list with the right item count, another count, a group or no
 * container at all, and the hosted runs' walks.
 * Expected: only a walk that speaks the list role with one item per step,
 * as NVDA or VoiceOver phrase it, passes.
 */
describe("list role", { tags: ["control"] }, () => {
  test("[SI-N05] The NVDA walk passes the list role check", () => {
    expect(() => expectListAnnounced(nvda, steps)).not.toThrow();
  });

  test("[SI-N05] The VoiceOver walk passes the list role check", () => {
    expect(() => expectListAnnounced(voiceOver, steps)).not.toThrow();
  });

  test("[SI-N05] The hosted NVDA walk passes the list role check", () => {
    expect(() => expectListAnnounced(nvdaHosted, steps)).not.toThrow();
  });

  test("[SI-N05] The hosted VoiceOver walk, with no list, fails the list role check", () => {
    expect(() => expectListAnnounced(voiceOverHosted, steps)).toThrow(
      "The screen reader must announce a list of 5 items",
    );
  });

  test("[SI-N05] The probe's list of three items passes the list role check", () => {
    expect(() =>
      expectListAnnounced(
        [
          ["list  with 3 items", "Probe first step completed"],
          ["current", "Probe current step"],
          ["Probe last step not completed"],
        ],
        probe,
      ),
    ).not.toThrow();
  });

  test("[SI-N05] A walk without the list role fails the list role check", () => {
    expect(() =>
      expectListAnnounced(
        replaced(nvda, 0, ["Personal information completed"]),
        steps,
      ),
    ).toThrow("The screen reader must announce a list of 5 items");
  });

  test("[SI-N05] A list with another item count fails the list role check", () => {
    expect(() =>
      expectListAnnounced(
        replaced(nvda, 0, [
          "list  with 3 items",
          "Personal information completed",
        ]),
        steps,
      ),
    ).toThrow("The screen reader must announce a list of 5 items");
  });

  test("[SI-N05] A VoiceOver group in place of the list fails the list role check", () => {
    expect(() =>
      expectListAnnounced(replaced(voiceOver, 0, ["group"]), steps),
    ).toThrow("The screen reader must announce a list of 5 items");
  });
});

/**
 * Scenario: phrase logs after Enter on Continue moves the consumer form to
 * the next step.
 * Expected: only speech that reads the status region's whole text passes.
 */
describe("status announcement", { tags: ["control"] }, () => {
  const status = "Step 4 of 5: Signature";

  test("[SI-N04] The status region's text passes the status check", () => {
    expect(() => expectStatusAnnounced([status], status)).not.toThrow();
  });

  test("[SI-N04] Empty speech fails the status check", () => {
    expect(() => expectStatusAnnounced([], status)).toThrow(
      "Speech must not be empty",
    );
  });

  test("[SI-N04] The previous step's status fails the status check", () => {
    expect(() =>
      expectStatusAnnounced(["Step 3 of 5: Supporting documents"], status),
    ).toThrow("Speech must announce the status");
  });

  test("[SI-N04] The new step's label alone fails the status check", () => {
    expect(() => expectStatusAnnounced(["Signature"], status)).toThrow(
      "Speech must announce the status",
    );
  });

  test("[SI-N04] The Continue button alone fails the status check", () => {
    expect(() => expectStatusAnnounced(["Continue, button"], status)).toThrow(
      "Speech must announce the status",
    );
  });
});
