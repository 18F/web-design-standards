// Known issues in the tooltip suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "TT-SPAN-NAME-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "A tooltip on plain text adds a Tab stop with no role and no name, so a screen reader announces it only as its text or not at all.",
    description:
      'packages/usa-tooltip/src/index.js: setUpAttributes sets tabindex="0" on every trigger but adds no role, so a span trigger becomes a focusable generic element, which has no role to announce and cannot take a name from its content.',
  },
  {
    name: "TT-NO-WRAPPER-LINK-UNCLOSED",
    kind: "core-bug",
    environments: "all",
    summary:
      "The no-wrapper example ends its link with a button end tag, so the browser reopens the link around the next control as a stray trigger.",
    description:
      "packages/usa-tooltip/src/test/test-patterns/test-usa-tooltip-no-wrapper.twig ends the Show on bottom link with </button>. The parser ignores that tag and leaves the link open; the end tag of the element that holds the example pops it, and the parser's reconstruct the active formatting elements step reopens a.usa-tooltip around the control that follows, which gets its own tooltip and Tab stop.",
  },
  {
    name: "TT-SCENARIO-LIST-NESTING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The footer and utility examples put their scenario lists inside paragraphs, which HTML does not allow.",
    description:
      "packages/usa-tooltip/src/test/test-patterns/test-usa-tooltip-utilities.twig nests each In this scenario ul inside a p. The parser closes the p before the ul, leaving an empty p and a stray </p> end tag.",
  },
  {
    name: "TT-RIGHT-BUTTON-DUPLICATE-TITLE",
    kind: "core-bug",
    environments: "all",
    summary:
      "The long right-hand utility button repeats its title attribute, so its markup is invalid.",
    description:
      'packages/usa-tooltip/src/test/test-patterns/test-usa-tooltip-utilities.twig gives the Show on Right button a title with the long tooltip text and a second, empty title="". Parsers keep the first one, so the tooltip still gets its text.',
  },
  {
    name: "TT-ICON-SIDE-POSITION",
    kind: "core-bug",
    environments: "all",
    summary:
      "When an icon's tooltip has no room above or below the icon, it moves to the side and covers the icon instead of sitting beside it.",
    description:
      "packages/usa-tooltip/src/index.js: positionRight sets the tooltip's left from tooltipTrigger.offsetLeft and offsetWidth, which an svg trigger lacks, so left becomes NaNpx and is dropped. findBestPosition, which tries right before left, then accepts the tooltip at its static position, on top of the icon; positionLeft, which sets a fixed left, is never reached.",
  },
  {
    name: "TT-LONG-TOOLTIP-TAP-SCROLL",
    kind: "core-bug",
    environments: ["chromium-touch"],
    summary:
      "In Chrome on a phone, tapping a trigger with a long tooltip scrolls the page, so the tap misses and the tooltip does not stay shown.",
    description:
      "packages/usa-tooltip/src/index.js: findBestPosition measures each trial position by placing the tooltip there, and a long tooltip's trial positions reach past the viewport. Mobile Chrome widens its layout viewport to fit them and scrolls the page, 114px under the RSS Feed tap, so the pointer leaves the wrapper, its mouseleave handler hides the tooltip and the click lands elsewhere.",
  },
  {
    name: "TT-OFFSCREEN-TRIGGER-POSITION",
    kind: "core-bug",
    environments: ["webkit"],
    summary:
      "In Safari, Tabbing onto a trigger below the screen can place its tooltip partly past the left edge of a narrow screen.",
    description:
      "packages/usa-tooltip/src/index.js: the focusin handler runs showToolTip, whose findBestPosition tests each position before WebKit scrolls the newly focused trigger into view. At 320px the Show on top trigger sat at 1187px in an 800px viewport, so all four failed and the tooltip kept its wrapped left trial, -85px to 75px. Chromium and Firefox scroll first.",
  },
];
