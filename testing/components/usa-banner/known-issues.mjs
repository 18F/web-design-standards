// Known issues in the banner suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "BN-BUTTON-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on the banner's button is too faint against the banner's light gray background.",
    description:
      "packages/usa-banner/src/styles/_usa-banner.scss, which the web component also compiles, `.usa-banner__button`: the `$theme-focus-color` outline (offset 0 from tablet up, `outline-offset: units(-0.5)` inside the full-width button below it) sits on the `$theme-banner-background-color` surface. blue-40v (#2491ff) against base-lightest (#f0f0f0): 2.81:1, needs 3:1.",
  },
  {
    name: "BN-CLOSE-ICON-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode on narrow screens, the open banner's close icon disappears, so its button shows nothing at all.",
    description:
      'packages/usa-banner/src/styles/_usa-banner.scss, which the web component also compiles, draws `.usa-banner__button[aria-expanded="true"]::after` below tablet with place-icon($banner-icon-close), a mask over a blue-60v (#005ea2) background-color with no forced-colors rule. Forced colors paint the 48 by 48px area all Canvas, and the header action is hidden and the button text is screen-reader only.',
  },
  {
    name: "BN-CLOSE-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "On narrow screens, the open banner's close icon square covers the right side of its button's focus outline.",
    description:
      'packages/usa-banner/src/styles/_usa-banner.scss, which the web component also compiles, draws `.usa-banner__button[aria-expanded="true"]::before` below tablet as an absolutely positioned 48 by 48px base-lighter (#dfe1e2) square pinned to the button\'s right edge. It paints over the inset `outline-offset: units(-0.5)` focus outline, hiding its right side and the last 48px of its top and bottom.',
  },
  {
    name: "BN-LOCK-DUPLICATE-ID",
    kind: "core-bug",
    environments: "all",
    summary:
      "A page with two banners gives both lock icons the same IDs, which must be unique on a page.",
    description:
      'packages/usa-banner/src/usa-banner.twig hardcodes id="banner-lock-title" and id="banner-lock-description" on the lock svg, unlike the content ID it builds from banner.id. With the default and .mil stories on one page each ID appears twice and the second svg\'s aria-labelledby resolves to the first desc. Both descs read Locked padlock icon, so the name stays correct.',
  },
  {
    name: "BN-LOCK-NAME-LANGUAGE",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the Spanish banners, the lock icon's name is English text marked as Spanish, so screen readers read it in the wrong voice.",
    description:
      'packages/usa-banner/src/usa-banner.twig names the lock svg by <desc>Locked padlock icon</desc> and usa-banner.component.js lockIcon() by aria-label="Locked padlock icon", both with no lang. The Spanish content files carry no translation, so the English name resolves to es on a Spanish page and inside <usa-banner lang="es">.',
  },
  {
    name: "BN-WEB-COMPONENT-CHEVRON-FORCED-COLORS",
    kind: "core-bug",
    environments: "all",
    summary:
      "In high-contrast mode on wider screens, the banner web component's closed button loses its chevron icon.",
    description:
      "packages/usa-banner/src/styles/_usa-banner.component.css sets `.usa-banner__button::after` background-color to `var(--theme-banner-chevron-color)` from tablet up, after the compiled _usa-banner.scss, which overrides its forced-colors ButtonText fill. Forced colors paint that masked background Canvas, so the closed button's 16px chevron disappears.",
  },
  {
    name: "BN-WEB-COMPONENT-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The banner web component's button names guidance that does not exist, so screen readers cannot tell which content it opens.",
    description:
      'packages/usa-banner/src/usa-banner.component.js render() sets aria-controls="gov-banner-default" on the button, but the .usa-banner__content div it shows and hides has no id, and nothing in the shadow root has that id, so the reference resolves to no element.',
  },
];
