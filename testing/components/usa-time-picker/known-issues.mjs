// Known issues in the time picker suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TP-HINT-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The time picker hint is not read out by screen readers once the page script runs.",
    description:
      "packages/usa-time-picker/src/index.js, transformTimePicker copies id, name, required, aria-label, aria-labelledby, disabled and aria-disabled from the template input to the generated select but not aria-describedby, so the hint relationship is dropped before the combo box builds its input. enhanceComboBox in packages/usa-combo-box/src/index.js drops it again (CX-HINT-RELATION-MISSING).",
  },
];
