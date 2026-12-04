// Known issues in the combo box suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "CX-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Combo boxes marked as unavailable still open their list and accept a new choice from the keyboard or mouse.",
    description:
      "packages/usa-combo-box/src/index.js copies aria-disabled to the input and buttons, but its click handlers check only the native disabled property and its input and keydown handlers check nothing, so typing, ArrowDown and clicks still filter, open and commit. packages/usa-time-picker/src/index.js builds its field with enhanceComboBox and inherits the defect.",
  },
  {
    name: "CX-HIGHLIGHT-REFERENCE-STALE",
    kind: "core-bug",
    environments: "all",
    summary:
      "A typed query that stops matching leaves the input pointing at the last option that matched.",
    description:
      "packages/usa-combo-box/src/index.js, displayList with data-disable-filtering moves the focused class to the first option when no option matches, but calls highlightOption only when firstFoundId is set, so the input keeps aria-activedescendant on the previous match.",
  },
  {
    name: "CX-CLEAR-FOCUS-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, the keyboard focus outline on the combo box clear button is not visible.",
    description:
      "packages/usa-combo-box/src/styles/_usa-combo-box.scss, .usa-combo-box--pristine .usa-combo-box__clear-input under forced-colors: active paints the X with add-color-icon as an SVG mask on the button itself, and the mask also clips the button's inset focus ring.",
  },
  {
    name: "CX-ARIA-DISABLED-CLEAR-SHOWN",
    kind: "core-bug",
    environments: "all",
    summary:
      "A combo box marked as unavailable with a value already chosen still shows its clear button, and keyboard users land on it.",
    description:
      "packages/usa-combo-box/src/index.js sets hidden on the clear button of an aria-disabled combo box, but .usa-combo-box--pristine .usa-combo-box__clear-input in packages/usa-combo-box/src/styles/_usa-combo-box.scss sets display: block, which overrides hidden, so the button stays visible and in the Tab order.",
  },
  {
    name: "CX-HINT-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Hint text written for a combo box is not read out by screen readers once the page script runs.",
    description:
      "packages/usa-combo-box/src/index.js copies required, aria-label and aria-labelledby from the select to the generated input but not aria-describedby, so the input loses its hint relationship.",
  },
  {
    name: "CX-PLACEHOLDER-CONTRAST",
    kind: "core-bug",
    environments: ["firefox", "webkit"],
    summary:
      "In Firefox and Safari, placeholder text in an empty combo box is too faint to read easily.",
    description:
      "packages/usa-combo-box/src/styles/_usa-combo-box.scss sets ::placeholder only for the disabled input, so the enabled placeholder keeps the browser default: ink (#1b1b1b) at 54% (#848484) against white (#ffffff): 3.75:1 in Firefox and #a9a9a9 against white: 2.35:1 in WebKit, needs 4.5:1. Chromium's default #757575 passes.",
  },
];
