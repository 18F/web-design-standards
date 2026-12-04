// Known issues in the link suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS",
    kind: "core-bug",
    environments: ["chromium", "windows-contrast"],
    summary:
      "In Chrome high-contrast mode, the icon that marks a link to another website disappears.",
    description:
      "packages/uswds-core/src/styles/mixins/general/external-link.scss, `external-link`: the ::after icon is a mask over background-color currentColor, with no forced-colors rule. Chromium forces that background to Canvas, so hiding the icon changes 0 pixels on each external link: 1:1 against Canvas, needs 3:1. Firefox keeps currentColor and paints the icon at 9.4:1.",
  },
];
