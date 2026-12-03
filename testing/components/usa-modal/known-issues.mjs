// Known issues in the modal suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "MD-BACKGROUND-EXPOSED",
    kind: "core-bug",
    environments: "all",
    summary:
      "While a modal is open, page content marked as explicitly visible to screen readers stays reachable behind the modal.",
    description:
      'In packages/usa-modal/src/index.js the NON_MODALS selector skips every body child with an aria-hidden attribute, so a sibling with aria-hidden="false" is never hidden while the dialog is open.',
  },
  {
    name: "MD-FOCUS-TRAP-OPTION-TAB",
    kind: "core-bug",
    environments: ["macos-voiceover"],
    summary:
      "In Safari, moving with Option+Tab past the last or first control of a modal leaves the modal while it is still open.",
    description:
      'focus-trap.js binds only "Tab" and "Shift+Tab", and keymap.js requires the event\'s modifiers to match exactly, so Alt+Tab and Alt+Shift+Tab, Safari\'s keys for Tabbing to every item, are never wrapped and move focus to the page behind the dialog or the browser toolbar. Both files are in packages/uswds-core/src/js/utils/.',
  },
  {
    name: "MD-FORCED-ACTION-FOCUS-TRAP",
    kind: "core-bug",
    environments: "all",
    summary:
      "After a click outside a modal that requires a choice, Tab moves through the page behind the open modal.",
    description:
      "packages/usa-modal/src/index.js builds its trap with packages/uswds-core/src/js/utils/focus-trap.js, whose keydown listener is on document.body and wraps Tab only from the wrapper's last focusable element. A click on the forced-action overlay moves focus to <body>, so Tab moves to the first control behind the dialog; Shift+Tab, caught for an element outside the trap's list, returns to the dialog.",
  },
  {
    name: "MD-NESTED-ESCAPE",
    kind: "core-bug",
    environments: "all",
    summary:
      "Pressing Escape in a calendar or dropdown list inside a modal closes the whole modal instead of only the calendar or list.",
    description:
      "packages/usa-modal/src/index.js passes Escape: onMenuClose to the focus trap (packages/uswds-core/src/js/utils/focus-trap.js), bound on document.body, which closes without checking event.defaultPrevented. The date picker's handleEscapeFromCalendar calls preventDefault but the combo box's handleEscape (packages/usa-combo-box/src/index.js) does not, so both need a change.",
  },
  {
    name: "MD-NESTED-FOCUS-TRAP",
    kind: "core-bug",
    environments: "all",
    summary:
      "In a modal with a date picker or combo box, Tab gets stuck on the close button and Shift+Tab leaves the modal.",
    description:
      "packages/uswds-core/src/js/utils/focus-trap.js picks its stops once at opening, with a selector that admits elements Tab cannot reach. Its first stop is the date picker's display: none internal input, so the wrap from the close button goes nowhere, Shift+Tab from the date field is not caught and leaves the dialog, and from an open calendar day, absent from the list, is caught but does not move.",
  },
  {
    name: "MD-REMOVED-OPENER-FOCUS-LOST",
    kind: "core-bug",
    environments: "all",
    summary:
      "If the page removes the button that opened a modal, closing it sends keyboard focus to the top of the page.",
    description:
      "In packages/usa-modal/src/index.js toggleModal only returns focus to the element named by data-opener. When that element is gone, no fallback is focused and focus drops to <body>.",
  },
  {
    name: "MD-VOICEOVER-DIALOG-DESCRIPTION",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, opening a modal announces its title but not its description, which is heard only when reading on.",
    description:
      "On focus entry VoiceOver speaks the dialog's name, role and focused control but never its aria-describedby text, even six seconds later or with hints on. A plain-HTML role=dialog with aria-describedby is read the same way, and NVDA reads both descriptions, so the cause is not USWDS markup.",
  },
];
