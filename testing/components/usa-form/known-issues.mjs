// Known issues in the form suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "FM-PASSWORD-PRESSED-INVERTED",
    kind: "core-bug",
    environments: "all",
    summary:
      "After the password is shown and hidden again, the show password button tells screen readers it is pressed while the password is hidden.",
    description:
      'packages/uswds-core/src/js/utils/toggle-form-input.js sets pressed = hasAttribute("aria-pressed") && aria-pressed !== "true", so the first click on .usa-show-password sets aria-pressed="false" as it shows the password and the second sets "true" as it masks it again.',
  },
  {
    name: "FM-RESET-LEGEND-UNGROUPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "The Reset password title is a legend outside any fieldset, so it names no group and the markup is invalid.",
    description:
      'packages/templates/usa-password-reset-form.twig puts <legend class="usa-legend usa-legend--large">Reset password</legend> directly in form.usa-form, before the fieldset. html-validate reports element-permitted-content, and browsers expose the words as plain text, not as a group name.',
  },
  {
    name: "FM-VALUE-PROPS-UNESCAPED",
    kind: "core-bug",
    environments: "all",
    summary:
      "The multiple sign-in pages print their placeholder description as raw HTML, so the markup is invalid and the paragraph shows nothing.",
    description:
      'packages/templates/usa-sign-in/includes/_value-props.twig outputs {{ settings.description }} without |e. The text starts with "<Here’s space", so html-validate reports close-order for an unclosed <Here> element and browsers render an empty <p> where the description belongs.',
  },
  {
    name: "FM-VALUE-PROPS-LANGUAGE",
    kind: "core-bug",
    environments: "all",
    summary:
      "On the Spanish multiple sign-in page the English tagline and value propositions are not marked as English, so they are read as Spanish.",
    description:
      'packages/templates/usa-sign-in/includes/_value-props.twig hard-codes the English tagline h2 and the three "Value proposition" paragraphs with no lang="en", so on the lang="es" page that usa-sign-in--multiple~lang-es.json describes they take the Spanish language.',
  },
  {
    name: "FM-SPANISH-TAGLINE-EMPTY",
    kind: "core-bug",
    environments: "all",
    summary:
      "On narrow screens the Spanish multiple sign-in page shows an empty first heading, which screen readers still list.",
    description:
      'packages/templates/usa-sign-in/includes/_usa-sign-in-multiple-inner.twig renders h1.desktop:display-none with {{ tagline }}, and usa-sign-in--multiple~lang-es.json sets no tagline, so below 1024px the page exposes a level 1 heading with no name before "Ingrese a su cuenta".',
  },
  {
    name: "FM-SPANISH-OPTION-DUPLICATE",
    kind: "core-bug",
    environments: "all",
    summary:
      "The Spanish multiple sign-in page has two sign-in options with the same name, so people cannot tell them apart.",
    description:
      'packages/templates/usa-sign-in/usa-sign-in--multiple/usa-sign-in--multiple~lang-es.json labels both the second and the third multiple item "Ingrese con <Legacy system 1>", where the English file names the third "Sign in with <Legacy system 2>".',
  },
  {
    name: "FM-MULTIPLE-ROW-OVERHANG",
    kind: "core-bug",
    environments: "all",
    summary:
      "Below 1024px the multiple sign-in pages are 4px wider than the viewport, because their grid row overhangs its container.",
    description:
      "packages/templates/usa-sign-in/includes/_usa-sign-in-multiple-inner.twig puts div.grid-row.margin-x-neg-205, 20px outside each side, in section.grid-container, whose padding is 1rem below 1024px, so the row overhangs 4px a side. Desktop browsers clip it under the body overflow-x: hidden USWDS sets, but on a Pixel 7 the layout viewport widens to 416px and a horizontal touch swipe pans the page 4px.",
  },
  {
    name: "FM-STATE-REQUIRED-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The State field shows the required asterisk but is not marked required, so screen readers and browsers treat it as optional.",
    description:
      'packages/templates/usa-address-form.twig marks the State label with abbr.usa-hint--required "*" as it does City, but select#state has no required attribute, while input#city does.',
  },
  {
    name: "FM-ERROR-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers do not read most error messages in the error form example, because they are not tied to their fields.",
    description:
      'packages/usa-form/src/test/test-pattern/test-usa-form.twig renders 13 of its 14 span.usa-error-message[role="alert"] with no id, so no field or fieldset references them; only #date-of-birth-error is in an aria-describedby.',
  },
  {
    name: "FM-ERROR-STATE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The error form example styles 12 fields as in error but marks none invalid, so screen readers report each as valid.",
    description:
      "packages/usa-form/src/test/test-pattern/test-usa-form.twig gives fields such as #with-hint-input, #fruit and #date-of-birth-month the usa-input--error class or a usa-form-group--error wrapper but no aria-invalid, so the accessibility tree reports all 12 as valid.",
  },
  {
    name: "FM-SSO-FOCUS-CONTRAST",
    kind: "core-bug",
    environments: "all",
    summary:
      "On the sign-in pages the SSO link's focus ring is too faint against the light gray page background.",
    description:
      "packages/templates/usa-sign-in/includes/_max.twig renders the SSO link as a.usa-button--outline on div.bg-base-lightest: _usa-sign-in-multiple-inner.twig includes it in the second column and _usa-sign-in-inner.twig, the single page in English and Spanish, below the form, so its focus ring has that background on both sides: blue-40v (#2491ff) against base-lightest (#f0f0f0): 2.81:1, needs 3:1.",
  },
  {
    name: "FM-PURPOSE-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "The name, address, email and password fields do not tell browsers what they ask for, so autofill cannot fill them reliably.",
    description:
      "usa-address-form.twig, usa-name-form.twig, usa-sign-in-form/usa-sign-in-form.twig and usa-password-reset-form.twig in packages/templates set no autocomplete, so fields such as #given-name, #zip, #email and #password-sign-in name no purpose like given-name, postal-code, email or current-password.",
  },
  {
    name: "FM-VOICEOVER-PASSWORD-UNLOGGED",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the speech when Tab reaches a password field cannot be captured, so its name and masked state are not verified.",
    description:
      "After Tab to a password field VoiceOver's cursor reads it, for example \"Password required invalid data secure edit text with autofill menu\", but its phrase log stays empty or holds only the autofill hint. The plain-HTML probe's password field is logged the same way, while the email field before it is logged with its name and states.",
  },
  {
    name: "FM-VOICEOVER-STATUS-UNSPOKEN",
    kind: "platform-gap",
    environments: ["macos-voiceover"],
    summary:
      "In Safari with VoiceOver, the saved address message is announced on some runs and not others, so screen readers cannot be checked for it.",
    description:
      'After Enter on Continue, the submit handler in testing/components/usa-form/fixture.mjs (consumerScript) fills p#address-receipt[role="status"] and focus stays on Continue, yet VoiceOver logged no new phrase within the capture in three of four hosted runs and spoke the message in the other. The probe\'s submit button fills its status the same way and is announced, and NVDA announces it.',
  },
  {
    name: "FM-WEBKIT-CARET-REVEAL",
    kind: "platform-gap",
    environments: ["webkit"],
    summary:
      "In Safari, Tab to a text field at the bottom of the window scrolls only until its text shows, so its bottom edge and focus ring stay hidden.",
    description:
      "Measured in Playwright WebKit on Linux: Tab to a text input partly or wholly below the viewport scrolls, a frame later, only until its text area shows, leaving its 8px bottom padding, border and focus ring below the edge. A plain-HTML input without USWDS ends 10px below the same way, while WebKit reveals a select whole and Chromium reveals both.",
  },
];
