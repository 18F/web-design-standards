// Known issues in the pagination suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "PG-PAGE-LIST-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "A seven-item page list is too wide for a 320px screen, so its first and last pages and their keyboard focus outlines are partly cut off.",
    description:
      "Below the tablet breakpoint packages/usa-pagination/src/styles/_usa-pagination.scss hides the arrows but keeps each .usa-pagination__item 40px wide with 4px side margins in a centered nowrap list. Seven items need 328px, so at 320px they span -4 to 324px, leaving 4px of the first and last 40px pages off screen.",
  },
  {
    name: "PG-ELLIPSIS-NAME-LANGUAGE",
    kind: "core-bug",
    environments: "all",
    summary:
      "In a Spanish section the English name of the hidden-pages marker is marked as Spanish, so screen readers read it in a Spanish voice.",
    description:
      'packages/usa-pagination/src/usa-pagination.twig hardcodes aria-label="ellipsis indicating non-visible pages" on .usa-pagination__overflow with no lang and no data field to translate it, so inside a consumer\'s <div lang="es"> the English name resolves to es.',
  },
  {
    name: "PG-VOICEOVER-STATUS-SILENT",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, choosing a page in the status example moves the page but the new page is not always announced.",
    description:
      'The consumer script in testing/components/usa-pagination/fixture.mjs (consumerScript) focuses the chosen page or the swapped arrow, then writes "Page 11 of 24" to its role=status region in the same click handler. VoiceOver speaks the refocused control and not the message within the key\'s capture: in four runs always after Space on the arrow and once after Enter on a page. NVDA announces both.',
  },
];
