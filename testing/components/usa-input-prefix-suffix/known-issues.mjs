// Known issues in the input prefix or suffix suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "PS-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "A card number or weight field marked as unavailable still accepts typing.",
    description:
      'packages/usa-input-prefix-suffix/src/usa-input-prefix.twig and usa-input-suffix.twig add aria-disabled="true" to the input, but nothing makes it read-only, so typing "1234" sets the value to "1234".',
  },
  {
    name: "PS-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable card number and weight fields look only slightly grayer than available ones.",
    description:
      "packages/usa-input/src/styles/_usa-input.scss and _usa-input-prefix-suffix.scss give the field, icon and suffix u-disabled: the fill goes from white (#ffffff) to disabled-lighter (#c9c9c9), 1.66:1, needs 3:1, and the icon and suffix from base (#71767a) to disabled-dark (#454545), 2.09:1. The .usa-input-group border changes only in forced colors, so it stays base-dark (#565c65) and the label ink.",
  },
  {
    name: "PS-ERROR-FIELD-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On the card number field in its error state, the keyboard focus outline is too faint against the red error border it touches.",
    description:
      "packages/usa-input-prefix-suffix/src/styles/_usa-input-prefix-suffix.scss, .usa-input-group--error input:focus: the outline offset of units($theme-input-state-border-width) lays the blue-40v ring (#2491ff) on the error-dark border (#b50909): 2.18:1, needs 3:1.",
  },
  {
    name: "PS-PURPOSE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The card number field does not tell browsers what it asks for, so autofill cannot offer the user's own card.",
    description:
      "packages/usa-input-prefix-suffix/src/usa-input-prefix.twig renders no autocomplete attribute and takes no parameter for one, so the card number field cannot declare cc-number.",
  },
];
