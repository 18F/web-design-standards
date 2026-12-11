// Known issues in the header suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "HD-CLOSE-NAME-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      'In three of the four header examples, the button that closes the mobile menu has no name, so screen readers announce only "button".',
    description:
      'packages/usa-nav/src/usa-nav__primary/usa-nav__primary.twig renders the close icon with alt="{{ nav.close.label }}" and no default. packages/usa-header/src/usa-header.json sets nav.close.label, as does usa-nav__primary.json beside the template, which the header stories never load, so the megamenu and extended stories, whose content files set no label, render an unnamed icon-only button.',
  },
  {
    name: "HD-CLOSE-FOCUS-CLIPPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the mobile menu, the keyboard focus outline on the close button is cut off at the right edge of the screen.",
    description:
      "packages/usa-nav/src/styles/_usa-nav.scss gives .usa-nav__close margin units(-1.5) units(-2) units(2) auto, so the 48px button sits flush with the panel's right edge and the panel clips the right side of its 4px outline.",
  },
  {
    name: "HD-CURRENT-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the default header, the bar under the current section covers the bottom of that item's keyboard focus outline.",
    description:
      'nav-border-basic in packages/usa-header/src/styles/_usa-header.scss draws add-bar(0.5, "primary", "bottom", 0, 2, -0.5) as an ::after on .usa-nav__primary-item > .usa-current, 4px below the box, over the bottom of the item\'s 4px outline.',
  },
  {
    name: "HD-CURRENT-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The header shows which section is current only by its look, so screen readers are not told which item is current.",
    description:
      "packages/usa-nav/src/usa-nav__primary/_primary-menu-macro.twig and packages/usa-nav/src/usa-nav__secondary/usa-nav__secondary.twig mark the current item with the usa-current class only, and packages/usa-header/src/index.js never sets aria-current.",
  },
  {
    name: "HD-MENU-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The mobile Menu button does not tell screen readers whether the menu is open or closed, or which menu it opens.",
    description:
      "packages/usa-header/src/_includes/usa-navbar.twig renders the menu button without aria-expanded or aria-controls, and toggleNav in packages/usa-header/src/index.js never sets them.",
  },
  {
    name: "HD-LAST-NAV-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "In the default header, the search form covers the right side of the keyboard focus outline on the last navigation link.",
    description:
      'packages/usa-header/src/styles/_usa-header.scss gives [role="search"] width: 100% of its section, so the 16px left margin from _usa-nav.scss lies over the last primary link, and position: relative from _usa-search.scss paints the form over the link\'s 4px outline on the right. The Chromium headless shell on Linux hints glyphs to whole pixels, so the form stops at its 264px max-width, 16px clear.',
  },
  {
    name: "HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS",
    kind: "core-bug",
    environments: ["chromium", "firefox", "windows-contrast"],
    summary:
      "In high-contrast mode, the next secondary link in the mobile menu covers the bottom of the focus outline on the link above it.",
    description:
      "packages/usa-nav/src/styles/_usa-nav.scss stacks .usa-nav__secondary-links items in the panel with no space between them, so the 4px outline extends into the next item's line. Under forced colors Chromium and Firefox, including Chromium under a Windows contrast palette, paint the next link's text backplate over it. WebKit paints no backplate.",
  },
  {
    name: "HD-SUBMENU-FOCUS-OBSCURED",
    kind: "core-bug",
    environments: "all",
    summary:
      "When Tab moves past an open navigation submenu, the submenu stays open and covers the focus outline on the next item.",
    description:
      "The focusout handler in packages/usa-header/src/index.js closes the dropdown only when focus leaves .usa-nav__primary, so Tab from a submenu's last link to the next primary item leaves the submenu open over the bottom of that item's outline.",
  },
  {
    name: "HD-VOICEOVER-MENU-SILENT",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, opening the mobile menu with Space moves focus to its Close button without announcing it.",
    description:
      "toggleNav focuses the Close button as it shows the panel, and VoiceOver neither speaks it nor moves its cursor there, even six seconds later. Removing the slide-in animation, overflow: hidden or the aria-hidden sweep does not help, a plain-HTML panel that hides its opener and focuses a button is also silent, and NVDA announces it.",
  },
];
