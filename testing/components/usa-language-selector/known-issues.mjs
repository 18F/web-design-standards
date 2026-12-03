// Known issues in the language selector suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "LN-ENGLISH-NAME-LANGUAGE",
    kind: "core-bug",
    environments: "all",
    summary:
      'Each language\'s English name, such as "(Arabic)", is marked as that language, so screen readers read the English words in the wrong voice.',
    description:
      'The three-or-more, unstyled and header variants, each a .twig in its own folder under packages/usa-language-selector/src, place {{ language.lang_label_en }} inside <span lang="{{ language.lang_att }}">, so the English gloss takes the foreign lang. The base usa-language-selector.twig renders no English name.',
  },
];
