// Known issues in the validation suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "VL-STATUS-REPEATED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers hear the met and unmet requirements more than once, including outdated lists while someone is still typing.",
    description:
      'packages/uswds-core/src/js/utils/validate-input.js, validate(): each input or change event makes a new debounce(…, 1000) per validator, never cancelled, that writes the whole summary. Typing "a", "A", "1" 100 ms apart in the code field writes it 6 times (3 texts, each twice) at 1000, 1100 and 1200 ms; Tab out writes it twice more. Expected: one write once typing pauses, at most one after Tab.',
  },
  {
    name: "VL-STATUS-SPOKEN-TWICE",
    kind: "core-bug",
    environments: ["windows-nvda"],
    summary:
      "NVDA reads the met and unmet requirements twice each time typing pauses.",
    description:
      "packages/usa-validation/src/index.js, createStatusElement(): the status span is polite, atomic and the field's aria-describedby. One key in the comment field writes the summary once, and NVDA read \"Cannot be empty status complete.\" twice. VoiceOver read it once. No probe has run, so the cause is inferred: NVDA read the character count's polite status, neither atomic nor a description, once.",
  },
  {
    name: "VL-HINT-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Hint text a site adds to a validated field is not read out by screen readers once the page script runs.",
    description:
      'packages/usa-validation/src/index.js, createStatusElement(): sets the field\'s aria-describedby to "<id>-sr-summary", replacing any reference the markup gives. A code field marked up with aria-describedby="code-hint" has a description of "" before typing and only the status after, so the hint is never read.',
  },
  {
    name: "VL-REQUIREMENT-GLYPH-FORCED-COLORS",
    kind: "core-bug",
    environments: ["firefox"],
    summary:
      "In Firefox high-contrast mode, the check mark beside a met requirement disappears.",
    description:
      "packages/uswds-core/src/styles/mixins/general/add-success-mark.scss, add-success-mark: the check is a background-image SVG (add-background-svg) on .usa-checklist__item--checked::before. Firefox forced colors computes background-image: none, so 0 pixels paint, needing 20 at 3:1. Chromium keeps url() images, so its mark stays.",
  },
  {
    name: "VL-CHECK-MARK-CONTRAST-FORCED-COLORS",
    kind: "core-bug",
    environments: ["windows-contrast"],
    summary:
      "In a dark high-contrast mode, the check mark beside a met requirement stays blue and is too faint on a dark background.",
    description:
      "packages/uswds-core/src/styles/mixins/general/add-success-mark.scss, add-success-mark: the check on .usa-checklist__item--checked::before is the fixed check--blue-60v SVG (add-background-svg), which Chromium forced colors keeps. On the installed dark palette, #005ea2 against Canvas rgb(32,32,32): 2.4:1, needs 3:1. The light palette and the emulated white Canvas pass, and Firefox drops the image.",
  },
  {
    name: "VL-COMMENT-SUBMIT-MISLABELED",
    kind: "core-bug",
    environments: "all",
    summary:
      'The comment form\'s button says "Submit code", which does not describe sending a comment.',
    description:
      'packages/usa-validation/src/usa-validation--textarea.twig copies the code form\'s submit input, value="Submit code", into the "Enter a comment" form. The button names a code, which the comment form does not collect.',
  },
];
