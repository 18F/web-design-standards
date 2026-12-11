// Known issues in the alert suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "AL-LINK-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on a link inside an alert is too faint against the alert's background color to stand out.",
    description:
      "_focus.scss in packages/uswds-elements draws a 4px solid #2491ff outline at offset 0 on [href]:focus, over the backgrounds alert-status-styles.scss in packages/uswds-core gives each alert. #2491ff against emergency (#9c3d10): 2.13:1, error (#f4e3db): 2.57:1, base-lightest (#f0f0f0), info (#e7f6f8), success (#ecf3ec) and warning (#faf3d1): 2.81 to 2.88:1, needs 3:1.",
  },
  {
    name: "AL-ICON-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode, the alert type icons disappear, because they are painted in the same color as the background.",
    description:
      "The add-color-icon mixin in packages/uswds-core/src/styles/mixins/general/icon.scss paints .usa-alert__body::before as a background color through a mask image with no forced-colors rule, so forced colors swap that color for Canvas: the icon paints 0 pixels instead of 324 to 590, needs at least 20 at 3:1. SA-ICON-FORCED-COLORS shares the cause; one change to add-color-icon fixes both.",
  },
  {
    name: "AL-NVDA-ALERT-HEADING",
    kind: "platform-gap",
    environments: ["windows-nvda"],
    summary:
      "NVDA announces an alert that appears on the page without its heading, so screen reader users hear only the alert's text.",
    description:
      'NVDA gives an inserted role="alert" element its Dialog behavior: the description is getDialogText (NVDAObjects/behaviors.py), which collects static text and links in paragraphs and sections but skips a heading, and event_alert speaks it, not the children. The plain HTML probe loses its heading too. VoiceOver reads both, and NVDA reads the success alert in full from the status region.',
  },
];
