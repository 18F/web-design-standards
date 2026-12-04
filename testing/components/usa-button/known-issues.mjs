// Known issues in the button suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "BT-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Buttons and button-styled links marked as unavailable still submit forms and follow links when pressed or clicked.",
    description:
      'packages/usa-button/src/usa-button.twig adds aria-disabled="true" to a native button, type="button" by default, and usa-button--links/usa-button--links.twig to a link, but nothing blocks activation: in the form example the check uses, the type="submit" button still submits on Enter, Space and click, the link navigates, and packages/usa-button/src/index.js maps Space on such a link to click().',
  },
  {
    name: "BT-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "In some button styles, an unavailable button looks almost as light or dark as an available one, so it stands out mainly by color.",
    description:
      "The button-disabled mixin (packages/uswds-core/src/styles/mixins/general/button-disabled.scss) gives every boxed button the same disabled colors, and the outline and unstyled rules their own. In the accent-cool, accent-warm, outline inverse and unstyled buttons these differ from the enabled colors by less than 3:1 in both label and body lightness.",
  },
  {
    name: "BT-OUTLINE-DISABLED-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, an unavailable outline button's label looks like an available button's.",
    description:
      'button-disabled (packages/uswds-core/src/styles/mixins/general/button-disabled.scss) gives every disabled button GrayText and a 2px GrayText border in forced colors, but an equal-specificity rule later in packages/usa-button/src/styles/_usa-button.scss, .usa-button--outline:disabled and [aria-disabled], sets color: color("disabled"), mapped to ButtonText, so only the label looks available.',
  },
  {
    name: "BT-UNSTYLED-TARGET-SIZE",
    kind: "core-bug",
    environments: "all",
    summary:
      "A text-style button is smaller than the minimum tap size and can sit too close to the button below it.",
    description:
      "The button-unstyled mixin (packages/uswds-core/src/styles/mixins/general/button-unstyled.scss) sets padding and margin to 0, so .usa-button--unstyled is about 15px tall (21px big) against 24px, with no vertical spacing. Wrapped or stacked under another button, its 24px spacing circle overlaps that button.",
  },
  {
    name: "BT-WRAP-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "When buttons wrap or stack on a narrow screen, the button below covers part of the keyboard focus ring.",
    description:
      "packages/usa-button/src/styles/_usa-button.scss makes .usa-button inline-flex with only margin-right and width 100% below mobile-lg, so wrapped or stacked buttons touch the line above. The 4px focus ring at its 4px offset extends 8px below the button, and the next button, painted after it, covers that part.",
  },
];
