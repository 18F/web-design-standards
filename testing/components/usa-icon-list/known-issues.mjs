// Known issues in the icon list suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "IL-RICH-TITLE-MISMATCH",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the rich icon list example, the volunteering item repeats the cash donation text, so its title does not describe it.",
    description:
      'packages/usa-icon-list/src/content/usa-icon-list~rich-content.json gives the third item, titled "Talk to trusted organizations about volunteering.", the first item\'s paragraph about financial contributions word for word. The rendered third paragraph equals the first and never mentions volunteering.',
  },
  {
    name: "IL-VOICEOVER-UNSTYLED-LIST",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, an icon list is likely read as separate lines of text, not as a list.",
    description:
      'packages/usa-icon-list/src/styles/_usa-icon-list.scss sets .usa-icon-list list-style-type: none (unstyled-list mixin) and .usa-icon-list__item display: flex, so items show no marker. WebKit drops the list role unless the list has role="list". Inferred from the list suite, where VoiceOver read the same plain-HTML probe that way. Adding role="list" keeps it. Chromium, which NVDA reads, keeps it.',
  },
];
