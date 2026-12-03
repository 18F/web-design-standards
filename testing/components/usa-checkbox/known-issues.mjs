// Known issues in the checkbox suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "CB-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Checkboxes marked as unavailable can still be checked with the keyboard or by clicking their label.",
    description:
      'packages/usa-checkbox/src/usa-checkbox.twig and usa-checkbox--tile.twig add aria-disabled="true" to the inputs, but nothing blocks activation, so Space and label clicks still change the checked state.',
  },
  {
    name: "CB-GLYPH-FORCED-COLORS",
    kind: "core-bug",
    environments: ["firefox"],
    summary:
      "In Firefox high-contrast mode, the check mark and the partly-selected dash disappear.",
    description:
      "packages/uswds-core/src/styles/mixins/helpers/checkbox-and-radio-colors.scss paints the check mark and the mixed dash as background-image SVGs (add-background-svg) on .usa-checkbox__input + label::before, also in its forced-colors block. Firefox forced colors removes background images, so no glyph paints there.",
  },
  {
    name: "CB-GRID-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "When grid checkboxes stack on a narrow screen, the next checkbox covers part of the keyboard focus outline.",
    description:
      'packages/usa-layout-grid/src/styles/_usa-layout-grid.scss, [class*="grid-col"] sets position: relative, so each stacked .usa-checkbox paints its white (#ffffff) background over the bottom 7px of the previous checkbox\'s 4px focus outline. The rows sit 34px apart at 320px wide.',
  },
  {
    name: "CB-INVERSE-ERROR-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a dark background, error messages keep their light-background red and are very hard to read.",
    description:
      'packages/usa-error-message/src/styles/_usa-error-message.scss, .usa-error-message keeps color("error-dark") inside the checkbox-colors("green-80", "green-warm-10v") sample: red-60v (#b50909) against green-80 (#293021): 1.95:1, needs 4.5:1.',
  },
  {
    name: "CB-INVERSE-GLYPH",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a dark background, the check mark is cut off and shows as a short curve.",
    description:
      "checkbox-and-radio-colors.scss (packages/uswds-core/src/styles/mixins/helpers) paints .usa-checkbox__label::before with the background shorthand, resetting background-size and background-position. Under the harness's id-scoped inverse theme it outranks the 12px centered size of .usa-checkbox__input:checked in _usa-checkbox.scss, so correct8-alt.svg paints unscaled from the top left, a short arc.",
  },
  {
    name: "CB-INVERSE-HINT-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a dark background, hint text keeps its light-background gray and is hard to read.",
    description:
      'packages/usa-hint/src/styles/_usa-hint.scss, .usa-hint keeps color("base") inside the checkbox-colors("green-80", "green-warm-10v") sample: gray-cool-50 (#71767a) against green-80 (#293021): 2.97:1, needs 4.5:1.',
  },
  {
    name: "CB-MIXED-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "A partly-selected checkbox looks partly selected, but screen readers announce it as not checked.",
    description:
      "packages/usa-checkbox/src/usa-checkbox.twig renders data-indeterminate, which checkbox-and-radio-colors.scss paints as a dash, but nothing sets the input's indeterminate property, so the accessibility tree exposes unchecked instead of mixed.",
  },
  {
    name: "CB-RTL-OFFSCREEN-INPUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "On right-to-left pages, the hidden checkbox inputs make the page scroll horizontally and push labels out of view.",
    description:
      "packages/uswds-core/src/styles/mixins/general/screen-reader.scss, sr-only places .usa-checkbox__input at left: -999em. A right-to-left page can scroll to that offset: about 17,000px of horizontal scrolling at 320px wide, and keyboard focus scrolls the labels out of view.",
  },
  {
    name: "CB-TILE-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On a checked tile checkbox, the keyboard focus outline is too faint against the tile's tinted background.",
    description:
      "packages/usa-checkbox/src/styles/_usa-checkbox.scss, .usa-checkbox__input:focus with focus-outline, against the checked tile tint from active-tile-colors in checkbox-and-radio-colors.scss: blue-40v (#2491ff) against primary at 10% (#e5eff6): 2.74:1, needs 3:1.",
  },
];
