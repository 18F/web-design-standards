// Known issues in the footer suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "FT-CONTACT-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: ["windows-contrast"],
    summary:
      "When the footer's phone and email links wrap onto two lines, the email link covers the bottom of the phone link's keyboard focus outline.",
    description:
      "packages/usa-footer/src/styles/_usa-footer.scss sets .usa-footer__contact-info line-height 18.66px under 22px links, each in a position: relative .grid-col-auto. Wrapped, they overlap 3.4px, and under forced colors the email link's text backplate hides the bottom of the phone link's 4px outline. At 320px they wrap only beside a classic Windows scrollbar, leaving under the 312px they need.",
  },
  {
    name: "FT-CONTACT-TARGET-SIZE",
    kind: "core-bug",
    environments: "all",
    summary:
      "When the footer's phone and email links wrap onto two lines, they overlap and sit too close together to tap reliably.",
    description:
      "packages/usa-footer/src/styles/_usa-footer.scss sets .usa-footer__contact-info line-height($theme-footer-font-family, 2), 18.66px at a 16.96px font, under 22px tall links. From 480px to about 600px wide the mobile-lg:grid-col-6 column wraps its two .grid-col-auto links: at 480px they overlap 3.4px, centers 19.6px apart, needs 24px. The tooltip test pattern wraps them at 1280px.",
  },
  {
    name: "FT-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The keyboard focus outline on most footer links, the sign-up field and button and the mobile section buttons is too faint on gray.",
    description:
      "The focus ring from packages/uswds-elements/src/styles/_focus.scss, blue-40v (#2491ff), borders the footer's base-lightest (#f0f0f0): 2.81:1, needs 3:1. Contact links sit on base-lighter (#dfe1e2): 2.44:1. _usa-footer.scss resets only the mobile section buttons' border, so the -4px offset ring borders the browser's button fill: 2.78:1 in Chromium, 2.64:1 in Firefox, 1.76:1 in Linux WebKit.",
  },
  {
    name: "FT-PRIMARY-LINK-FOCUS-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "Below 480px wide, the keyboard focus outline on each default and slim footer navigation link is cut off at the edges of the screen.",
    description:
      "Below mobile-lg packages/usa-footer/src/styles/_usa-footer.scss gives .usa-footer__nav padding-x 0, so with its grid-gap row each block .usa-footer__primary-link spans the viewport, 0 to 320px at 320px. Its 4px outline at offset 0 falls outside, where body overflow-x: hidden clips it. The big footer's section buttons avoid this with a neg-05 outline offset.",
  },
  {
    name: "FT-SOCIAL-LINK-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "The focus ring on each footer social link has too little contrast with the link's own gray fill.",
    description:
      "packages/usa-footer/src/styles/_usa-footer.scss fills .usa-footer__secondary-section base-lighter (#dfe1e2) and .usa-social-link black-transparent-10 over it, rgb(200, 202, 203). The blue-40v (#2491ff) focus ring at offset 0 gets 1.94:1 inside and 2.44:1 outside, needs 3:1. Under forced colors the link keeps the ring on its own lightgrey fill: 2.14:1.",
  },
];
