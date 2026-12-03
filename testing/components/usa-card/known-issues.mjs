// Known issues in the card suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "CD-BODY-PARAGRAPH-NESTING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The test example puts paragraphs and a list inside a paragraph, which HTML does not allow.",
    description:
      "packages/usa-card/src/usa-card.twig wraps card.content | raw in a p of its own, so block content passed in is nested in a paragraph, and test-usa-card.json gives the first card two p elements and the second an ol.usa-list. The parser closes the outer p before each, leaving an empty p and a stray </p> end tag in both bodies; the template's wrapper and the test content both need a change.",
  },
  {
    name: "CD-GRAY-CARD-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The focus ring on the link in each gray test card has too little contrast with the card's gray fill.",
    description:
      "packages/usa-card/src/test/test-patterns/test-usa-card.json gives the first and sixth cards container_overrides bg-base-lightest, rgb(240, 240, 240). The global [href]:focus ring (uswds-elements _focus.scss), blue-40v rgb(36, 145, 255) at the button's 4px offset, gets 2.81:1 with that fill on both sides, needs 3:1.",
  },
  {
    name: "CD-VOICEOVER-UNSTYLED-LIST",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the card group is read as separate cards, not as a list, because it shows no bullets.",
    description:
      'packages/usa-card/src/styles/_usa-card.scss gives .usa-card-group list-style-type: none through add-list-reset. WebKit drops the list role from such a list unless it has role="list"; Chromium, which NVDA runs, keeps it. VoiceOver\'s first step into the default story read "heading level 2 Card", no list. The card probe has not run, so the cause is inferred from LS-VOICEOVER-UNSTYLED-LIST.',
  },
];
