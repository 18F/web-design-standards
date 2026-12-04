// Known issues in the step indicator suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SI-HEADING-WRONG-STEP",
    kind: "core-bug",
    environments: "all",
    summary:
      "The heading always names Supporting documents, so in a shorter example it names a step that is not the current one.",
    description:
      "packages/usa-step-indicator/src/usa-step-indicator.twig writes the literal text Supporting documents in .usa-step-indicator__heading-text instead of the current step's label. The short example, with Household status current, renders the heading Step 2 of 3 Supporting documents.",
  },
  {
    name: "SI-CURRENT-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Without labels, screen readers find a list of blank steps and none of them is marked as the current step.",
    description:
      "usa-step-indicator.twig sets aria-current only when showLabels is true and hides the segment list only when noLabels is true. The no-labels story data sets showLabels false and never sets noLabels, and the modifier hides every label, so the list exposes 5 empty items with 0 marked current.",
  },
  {
    name: "SI-SEGMENTS-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode the step bars and counter circles disappear, so nothing shows which steps are done.",
    description:
      "_usa-step-indicator.scss draws each segment bar as an ::after background-color and each counter circle as a ::before background-color and box-shadow, with no forced-colors rule. Forced colors remove both: the bars paint 0 changed pixels in Chromium and Firefox, only the counter digits are left, and a completed step paints the same as one not completed.",
  },
  {
    name: "SI-STATUS-SPACE-MISSING",
    kind: "core-bug",
    environments: ["macos-voiceover", "windows-nvda"],
    summary:
      'Screen readers run each step\'s name into its status, so "Personal information completed" is read as "Personal informationcompleted".',
    description:
      'usa-step-indicator.twig separates each label from its usa-sr-only "completed" or "not completed" span only by template whitespace. The span is position: absolute, so that space ends the line and is dropped. NVDA and VoiceOver both read "Personal informationcompleted" and "Signaturenot completed".',
  },
  {
    name: "SI-HEADING-SPACE-MISSING",
    kind: "core-bug",
    environments: ["windows-nvda"],
    summary:
      'NVDA runs the heading\'s step count into the step name, so it reads "of 5Supporting documents".',
    description:
      '_usa-step-indicator.scss makes .usa-step-indicator__heading a flex row, so .usa-step-indicator__heading-counter and .usa-step-indicator__heading-text are flex items with a gap but no text space between them. NVDA reads the heading as "Step, 3, of 5Supporting documents". VoiceOver reads a space between the parts.',
  },
  {
    name: "SI-VOICEOVER-UNSTYLED-LIST",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the steps are read as separate lines of text, not as a list.",
    description:
      'packages/usa-step-indicator/src/styles/_usa-step-indicator.scss gives .usa-step-indicator__segments list-style: none. WebKit then drops the list role from a list that shows no markers unless it has an explicit role="list" or sits in a navigation landmark, as the list suite found. Adding role="list" to the segment list would keep the role. NVDA and the other browsers keep it.',
  },
];
