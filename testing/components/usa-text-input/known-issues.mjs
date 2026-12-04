// Known issues in the text input suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TI-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Text inputs and textareas marked as unavailable still accept typing.",
    description:
      'packages/usa-input/src/usa-input.twig adds aria-disabled="true" to the input and the textarea, and packages/usa-input/src/styles/_usa-input.scss and packages/usa-textarea/src/styles/_usa-textarea.scss gray them with u-disabled, but nothing makes them read-only, so typed text fills both fields.',
  },
  {
    name: "TI-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable text inputs and textareas look only slightly grayer than available ones.",
    description:
      'packages/usa-input/src/styles/_usa-input.scss and packages/usa-textarea/src/styles/_usa-textarea.scss, &:disabled and &[aria-disabled="true"] with u-disabled: the fill turns disabled-lighter, white (#ffffff) against #c9c9c9: 1.66:1, and the text turns disabled-dark, ink (#1b1b1b) against #454545: 1.80:1. Each needs 3:1, and the base-dark (#565c65) border and the label stay the same.',
  },
  {
    name: "TI-ERROR-DESCRIPTION-MISSING",
    kind: "core-bug",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, moving to a text input in error does not read its error message.",
    description:
      'packages/usa-input/src/usa-input.twig gives span.usa-error-message role="alert" and names it in the input\'s aria-describedby. On Tab VoiceOver read the input only as "Text input label edit text". In the same run it read hints and an error without the alert role, linked the same way, in the form suite, and NVDA reads this message.',
  },
  {
    name: "TI-SUCCESS-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "A text input or textarea marked successful shows it only by its look, so screen readers are not told the field succeeded.",
    description:
      "packages/usa-input/src/usa-input.twig marks the success state with the usa-input--success class only, which _usa-input.scss paints as a 4px rgb(0, 169, 28) border (3.14:1 on white). No text, description or state is added, so the accessibility tree matches the default story.",
  },
  {
    name: "TI-VOICEOVER-SECOND-ALERT-ONLY",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, when a page adds two error messages at once, only the second is read aloud.",
    description:
      "After a click or submit that inserts two role=\"alert\" elements in one task, VoiceOver's phrase log holds only the second. The plain HTML probe at /native-prerequisite in testing/components/usa-text-input/fixture.mjs loses its first alert the same way as the review form's submit handler, so the error span's markup is not the cause. A single inserted alert is announced, and NVDA reads both.",
  },
];
