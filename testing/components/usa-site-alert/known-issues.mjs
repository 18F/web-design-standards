// Known issues in the site alert suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "SA-ICON-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode the info and emergency icons disappear, because they are drawn in the same color as the background.",
    description:
      "packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss, `add-alert-icon`: `add-color-icon` paints `.usa-alert__body::before` as a masked `background-color` with no forced-colors rule, so forced colors turn it into Canvas on a Canvas body: #ffffff against #ffffff, 1:1 and 0 pixels painted, needs 3:1. AL-ICON-FORCED-COLORS shares the cause; one change to add-color-icon fixes both.",
  },
  {
    name: "SA-LINK-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on a link in the site alert is too faint against the gray, light blue or dark orange background.",
    description:
      "packages/uswds-elements/src/styles/_focus.scss, `[href]:focus`: the `$theme-focus-color` outline (offset 0) on each link borders the alert body fill. blue-40v (#2491ff) against base-lightest (#f0f0f0): 2.81:1, info-lighter (#e7f6f8): 2.88:1 and emergency (#9c3d10): 2.13:1, needs 3:1.",
  },
];
