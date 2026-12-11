// Known issues in the character count suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "CC-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Character count fields marked as unavailable still accept typing and update their count.",
    description:
      'packages/usa-character-count/src/usa-character-count.twig adds aria-disabled="true" to the input and textarea, but nothing makes them read-only, so keyboard typing still changes the value and the count status.',
  },
  {
    name: "CC-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable character count fields look only slightly grayer than available ones.",
    description:
      'packages/usa-input/src/styles/_usa-input.scss and packages/usa-textarea/src/styles/_usa-textarea.scss, &:disabled and &[aria-disabled="true"] with u-disabled: the fill turns disabled-lighter, white (#ffffff) against #c9c9c9: 1.66:1, and the text turns disabled-dark, ink (#1b1b1b) against #454545: 1.80:1. Each needs 3:1, and the base-dark (#565c65) border and the label stay the same.',
  },
];
