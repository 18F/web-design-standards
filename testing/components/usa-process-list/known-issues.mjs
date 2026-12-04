// Known issues in the process list suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "PL-LIST-ROLE-MISSING",
    kind: "core-bug",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the steps are read as separate headings and text, not as a list.",
    description:
      'packages/usa-process-list/src/styles/_usa-process-list.scss gives .usa-process-list list-style-type: none (unstyled-list), and each number is a position: absolute, display: flex ::before. VoiceOver read each story\'s first title, as "heading level 4 Start a process", with no list before it. It read the counted probe, an inline ::before counter, as a list, and NVDA reads the stories as lists.',
  },
  {
    name: "PL-STEP-NUMBER-MISSING",
    kind: "core-bug",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the steps are read without their numbers.",
    description:
      'packages/usa-process-list/src/styles/_usa-process-list.scss shows each number only as counter(usa-numbered-list) in a position: absolute, display: flex .usa-process-list__item::before. VoiceOver read no number in any story, and each no-text step only as its title, as "Start a process.". It read the counted probe\'s inline ::before numbers. NVDA reads these.',
  },
];
