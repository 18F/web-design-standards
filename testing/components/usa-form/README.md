# usa-form accessibility tests

Vitest and Playwright tests against the real form pattern Twig templates and compiled USWDS assets: the shipped `mailing-address`, `name`, `reset-password`, `sign-in`, `sign-in-spanish`, `sign-in-multiple`, `sign-in-multiple-spanish`, `disabled` and `error` stories, and consumer examples with site validation, a review step and a sticky header. They check the legends, labels, hints and instructions and how they reach each field, the show password button (`packages/_usa-password`), errors and the saved status message on a consumer page, keyboard, pointer and touch use, focus rings, contrast and forced colors, autofill purposes, the language of the Spanish pages' parts, reflow at 320px, with text spacing, at browser zoom up to 400% and on a phone, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "form/*"
```

This builds unchanged USWDS source, then runs every `form/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "form/chromium" -t FM-K04
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-A01` axe reports no violations in every story, with the passwords shown, at 320px for the multiple sign-in pages, and on the consumer pages empty, with errors, after saving, with the review shown and below the sticky header. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-C01` the legends, instruction, labels, hints and alert carry the shipped wording. `FM-C02` the show password button says what a press does before and after it, and the submit button names its action. `FM-C03` the links and sign-in options name where they go. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-E01` the instruction above the first field explains the asterisk, which is an abbreviation titled "required". On the validation page, `FM-E02` a failed submit shows each error by its field, marks it invalid and focuses City, `FM-E03` the ZIP code error gives examples the field's own pattern accepts, and `FM-E04` correcting each field clears its error and Continue saves once. `FM-E05` on the review page the address is reviewed, edited with its entries kept and saved only on request, by keyboard alone. `FM-E06` pasted credentials and new passwords fill their fields as trusted pastes and the show password button reveals them. Each has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `FM-W01` installed light and dark palettes keep the sign-in field borders, the submit button edge and every focus ring visible at 3:1. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-K01` Tab and Shift+Tab move through each story's fields, buttons and links in order and out. `FM-K02` they cross the error collection without a trap. `FM-K03` they skip every control of the disabled collection. `FM-K04` Space and Enter show and hide the passwords with focus left on the button. `FM-K05` no context change on focus, and `FM-K06` none while typing into every text field of the address, name, reset password and sign-in forms. Each has a control. |
| `markup.unit.test.mjs` | `unit` | `FM-M01-template`, `FM-M01` and `FM-M01-consumer` the Twig markup, each rendered response and the consumer pages have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule and positive controls for the reset password form with its legend in a fieldset and the multiple sign-in page with its description escaped. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-P01` each field, button and link is at least 24px or spaced apart, the address and name fields and each sign-in option and call to action at least 24px, all uncovered, the sign-in form and multiple sign-in pages at 320px too. `FM-P02` clicking a label focuses its field. `FM-P03` each accessible name contains its visible text. `FM-P04` a mouse press on the show password button or Continue that moves off does nothing. `FM-P05` clicks show and hide the passwords. Each has a control, and `FM-P01` one for a field shorter than 24px. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-O01` legends, instructions, labels, hints, alerts, fields, buttons and links are read in the order they are painted, the sign-in form at 320px too, and each consumer error message is read between its label and field. `FM-O02` the sign-in card is read before the value propositions beside or below it. Each has a control, and `FM-O01` one for an error message after its field. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-R01` text and fields fit at 320px with entries made and after a failed submit, with controls for a wide city field, a clipped hint and columns that do not wrap, and a positive control for the multiple sign-in row fitted to its container. `FM-R02` text spacing keeps text, fields and entries fully visible, in the disabled and error collections too, with controls for a fixed-height legend and fixed-height error messages. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `FM-Z01` every story and the validation errors fit from 125% to 200% browser zoom, each single form with entries made. `FM-Z02` the mailing address, reset password and sign-in forms fit at 400%. Each has a fit control, and `FM-Z01` controls for a collection field wider than the viewport, multiple sign-in columns that do not wrap and a multiple sign-in page that scrolls to its overhanging row. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `FM-N00` prerequisites on the plain HTML probe. `FM-N01` Tab to each name and sign-in field announces its label, an edit role, its hint and its required state. `FM-N02` the reset password and sign-in fields are announced masked, then plain once the show password button is pressed. `FM-N03` a failed submit on the validation page announces City as invalid with its error. `FM-N04` saving the address announces the saved message while focus stays on Continue. |
| `semantics-icons.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-S16` the alert icons and the collections' input prefix icon are hidden as decoration and their combo box, date picker and time picker icon buttons are named. `FM-S16-filled` the same with a fruit, time and PDF chosen, adding the clear buttons and the hidden file preview. `FM-S16-calendar` the calendar's navigation buttons are named in its day and year views, and its month view shows no icon. Controls for an exposed prefix icon, an unnamed toggle, alert icon text and an exposed file preview. |
| `semantics.chromium.test.mjs` | `chromium` | `FM-S14` the tree Chromium gives screen readers marks the sign-in fields and City required. `FM-S15` it marks each field in error invalid, and on the validation page described by its error. Controls for both, one for a field in error not described by its error, and a positive control for the error collection with `aria-invalid` fields. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-S01` each legend names a group holding its fields. `FM-S02` each field is named by its visible label. `FM-S03` the name hints describe their fields. `FM-S04` each field with the asterisk is required. `FM-S05` and `FM-S06` the show password button controls its fields and is pressed exactly while they are shown. `FM-S07` autofill purposes. `FM-S08` the English parts of the Spanish multiple sign-in page are marked as English. `FM-S09` every heading has a name at 320px. `FM-S10` sign-in options have distinct names. `FM-S11` each error message is tied to its own field, the first field after it. `FM-S12` the value proposition images are decorative. `FM-S13` the disabled collection exposes every control disabled. Each has a control; each known issue has a positive control. |
| `speech.unit.test.mjs` | `unit` | `FM-N01` to `FM-N04` controls for the field, button and status speech parsers the native test uses. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-L01` saving the address fills the status message without moving focus, with controls for a page that moves focus to it and a status region hidden from screen readers. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `FM-T01` a touch press on the show password button or Continue acts only on release over the button, and one that slides off does nothing, with a control for each button acting on touch start. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `FM-T02` a tap on each label focuses its field, typed entries and a tap on the show password button work, and the form fits a phone in portrait and landscape with its entries kept, with controls for a clipped legend and a label whose taps are cancelled. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `FM-V01` and `FM-V02` painted focus rings on fields, buttons, links and sign-in options, in the Spanish examples too. `FM-V03` text contrast. `FM-V04` the contrast of field borders, in error too, button and sign-in option edges, and the focus rings of every field, button, link and sign-in option. `FM-V05` errors shown by a painted bar at 3:1 or a thicker border and a message, not color alone. `FM-V06` the sign-in borders and rings, with their contrast, under emulated forced colors. `FM-V07` each focused address field stays below the sticky header. Each has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openForm` fixture. |
| `fit.mjs` | The text, field and button fit check of a single form story and of the disabled and error collections, and the fit checks of a multiple sign-in page and of one at browser zoom. |
| `fixture.mjs` | The form page server, its variants, the consumer examples, the native probe and the CLI entry. |
| `form.mjs` | Each story's groups, fields (label, hint, role, required state, purpose and sample keys), instruction, alert, show password button, submit button and link; the multiple sign-in content; sentinels, focus stops and the fill and submit helpers. |
| `known-issues.mjs` | The suite's known issues. |
| `paint.mjs` | The control selectors, the focus ring moves for the show password button, submit button and link with an optional ring contrast check, the border and focus ring contrast of every field, and the forced colors check of the sign-in form. |
| `speech.mjs` | The spoken-text parsers for a field's label, edit role, hint and required, masked and invalid states, for a button's name and role, and for a status message. |
| `zoom.mjs` | The zoom driver: `openZoomedForm`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` renders the upstream Twig templates with each shipped story's parameter file or args, chosen with the `variant` query parameter. The stories have no default, so a request without `?variant` renders `mailing-address`. A story whose data declares a language is served on a page in that language, so the Spanish stories sit on `lang="es"` pages, as on a Spanish site. Fixtures never repair product behavior.

- Variants: `mailing-address`, `name`, `reset-password`, `sign-in`, `sign-in-spanish`, `sign-in-multiple`, `sign-in-multiple-spanish`, `disabled` and `error`. The last two render the test collection `test-usa-form.twig` with its disabled or error state.
- Integrations: `validation` builds a consumer address form around the unchanged mailing address story. It validates on submit, shows an error message after each failing field's label, ties it with `aria-describedby`, sets `aria-invalid`, focuses the first failing field and fills a `role="status"` paragraph with "Address saved: ..." when the address is valid. `review` adds a review step with Edit address and Save address buttons. Nothing is sent anywhere: saves are recorded in `window.submissions`.
- Query parameters: `layout=sticky` places a single story below a sticky page header. The multiple sign-in pages render their own `<main>` directly in `<body>` and reject `layout`.
- Probe: `/native-prerequisite` is a bare page without USWDS assets holding a required email field, a password field with a plain button that shows it, a field marked invalid and described by its error, a plain button that fills a status message, and a plain submit button whose form's submit handler fills another, as the validation example's does.
- Sentinels: the "Before forms" and "After forms" buttons sit before and after the example.

## Notes

### Show password button

`toggle-form-input.js` sets the target pressed state to `hasAttribute("aria-pressed") && aria-pressed !== "true"`. The template sets no `aria-pressed`, so the first press shows the password and sets `aria-pressed="false"`, and the second masks it and sets `"true"`. `FM-S06` checks the pressed state after each press and is tagged `FM-PASSWORD-PRESSED-INVERTED`. 
The last field's focus ring covers the top edge of the show password button's ring, so `FM-V02` reaches that button with Shift+Tab from the submit button.

### Consumer validation

USWDS ships error styles and messages for these forms but no checking, so 3.3.1, 3.3.3, 3.3.4, 3.3.7 and 4.1.3 are tested on the consumer pages. USWDS styles `.usa-error-message` `display: block`, which overrides the `hidden` attribute, so each message sits in a plain wrapper the site hides.

### Multiple sign-in row overhang

Below 1024px the grid row reaches 20px past each side of a container padded 16px, so at 320px the document is 324px wide, which `FM-R01` measures. Desktop browsers clip the extra 4px under the `body { overflow-x: hidden }` USWDS sets, so only programmatic scrolling reaches it, and nothing visible is cut: the overhang is column padding. In an emulated Pixel 7 the layout viewport widens to 416px for the 412px screen and a horizontal touch swipe pans the page 4px. The positive control pads the container 20px and passes.

From 150% browser zoom the 1280px window is narrower than 1024px and the document is again 4px wider than the viewport, 857px at 150% and 644px at 200%. The desktop browser clips the overhang and the user cannot scroll to it, so `FM-Z01` measures the multiple sign-in pages with the block text check, which tells clipped overflow from scrolling, and keeps all their text inside the viewport. A control whose body shows its horizontal overflow fails it.

### Icons

`FM-S16` lists every icon the collections and the reset password alert show, from `img` and `svg` elements and from CSS background and mask images, and how each reaches the accessibility tree. The alert icons are `::before` content with no text beside the alert heading, the input prefix icon and its wrapper are `aria-hidden`, and the PDF preview is an empty-alt image inside an `aria-hidden` preview beside the file name, so each is decoration. The combo box and time picker toggle and clear buttons, the date picker button and the calendar's navigation buttons show only an icon and are named by `aria-label`. A select's arrow belongs to the select, and the combo box and time picker keep their selects visually hidden, so selects are left out.

### Safari caret reveal

In Linux WebKit, Tab to a text input partly or wholly below the window scrolls only until its text area shows, a frame after the key press. In the name story's 1280 by 900 window the last field ends 8px below the edge, and in the 390 by 650 sticky header window City ends 9px below it, so its bottom padding, border and focus ring stay hidden. A plain-HTML input without USWDS ends 10px below the same way, while WebKit reveals a select whole and Chromium reveals both. `FM-V01` for the name story and `FM-V07` are tagged `FM-WEBKIT-CARET-REVEAL` and run in Chromium and Firefox; the other stories' `FM-V01` runs in WebKit too.

### Lanes and examples not tested

- The `disabled` collection's `aria-disabled` state, which the story's disabled state control also offers, is not a variant: each control's `aria-disabled` behavior, which keeps it focusable, belongs to its own suite, as in the checkbox and memorable date suites, and the collection checks here read `disabled`.
- The controls of the `disabled` and `error` collections (checkbox, radio, select, combo box, date and time pickers, file input, range slider, character count, input mask, input prefix and suffix, memorable date and text input) belong to their own suites. Here the collections are checked for axe, markup, Tab order and traps, disabled exposure, icon text alternatives, error relations, error contrast, error cues, text spacing and browser zoom up to 200%, not for reflow.
- Browser zoom from 125% to 200% covers every story and the validation errors. At 400% and on a phone only the mailing address, reset password and sign-in forms are checked, and the other forms and the multiple sign-in pages at 320px wide instead.
- The native test leaves out the Spanish stories: on their `lang="es"` pages a screen reader can speak state words in Spanish.
- The State select's chosen value contrast belongs to the select suite. The protocol reports no required property for a select, so `FM-S14` leaves State out and `FM-S04` reads its DOM `required`.
- `fit.mjs` checks the text for overlap with other text only. The alert heading, fields and buttons are checked for clipping and fit in the viewport, not for overlap with the text. In the collections the input prefix and suffix, which set a line height of 0, and the range value, whose box USWDS sizes at 5% of the row so its text outgrows it, are kept inside the viewport but not measured against their own boxes; the input prefix and suffix and range slider suites check their paint.

### Behavior not registered as a known issue

- The sign-in email and password fields are `required` but show no asterisk and the form has no instruction. Both fields are needed to sign in, as the legend and button say.
- `preferred-name` and `urbanization` have no autofill token in HTML, so `FM-S07` checks only the fields that have one.
- The reset password form asks for the new password twice, which the 3.3.7 security exception allows.
- On narrow screens the multiple sign-in pages have two level 1 headings, the tagline and the title. axe's heading rules are best practices, which `FM-A01` does not run.
- The show password button's `title` is its description. The English stories' "Toggle password" names no state, but the Spanish "Muestre la contraseña" stays after a press while the button reads "Esconda la contraseña". The button's name, which screen readers read first, always says what a press does, and no criterion requires a description.
- Placeholder content: the reset password alert reads "Length requirements Character constraints, if any", the second value proposition repeats "Value proposition 1:", the create account section renders an empty `<p><strong></strong></p>` because no story sets `create_account.label`, and every link points to `javascript:void()`.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `FM-ERROR-RELATION-MISSING` | USWDS defect | every environment | `FM-S11` |
| `FM-ERROR-STATE-MISSING` | USWDS defect | every environment | `FM-S15` |
| `FM-MULTIPLE-ROW-OVERHANG` | USWDS defect | every environment | `FM-R01` |
| `FM-PASSWORD-PRESSED-INVERTED` | USWDS defect | every environment | `FM-S06` |
| `FM-PURPOSE-MISSING` | USWDS defect | every environment | `FM-S07` |
| `FM-RESET-LEGEND-UNGROUPED` | USWDS defect | every environment | `FM-M01-template`, `FM-M01`, `FM-S01` |
| `FM-SPANISH-OPTION-DUPLICATE` | USWDS defect | every environment | `FM-S10` |
| `FM-SPANISH-TAGLINE-EMPTY` | USWDS defect | every environment | `FM-S09` |
| `FM-SSO-FOCUS-CONTRAST` | USWDS defect | every environment | `FM-V04` |
| `FM-STATE-REQUIRED-MISSING` | USWDS defect | every environment | `FM-S04` |
| `FM-VALUE-PROPS-LANGUAGE` | USWDS defect | every environment | `FM-S08` |
| `FM-VALUE-PROPS-UNESCAPED` | USWDS defect | every environment | `FM-M01-template`, `FM-M01` |
| `FM-VOICEOVER-PASSWORD-UNLOGGED` | Platform limitation | `macos-voiceover` | `FM-N00`, `FM-N01`, `FM-N02` |
| `FM-VOICEOVER-STATUS-UNSPOKEN` | Platform limitation | `macos-voiceover` | `FM-N04` |
| `FM-WEBKIT-CARET-REVEAL` | Platform limitation | `webkit` | `FM-V01`, `FM-V07` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `FM-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project form/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each test Tabs from the sentinel through `pressToFocus` from `#support/native/tab-walk.mjs`, given the suite's reading of the focused stop, which checks DOM focus and that the page has focus before it reads the speech. `speech.mjs` removes the label and any hint or error before it looks for roles and states, so a label such as "Required code" never supplies a state. NVDA says "protected" and VoiceOver "secure" for a masked field, and "invalid entry" or "invalid data" for an invalid one. `FM-N00` runs the same checks on the plain HTML probe, so a story's failure can be told apart from the reader's own phrasing.

In the first hosted run, Tab to a password field moved VoiceOver's cursor there, and the cursor read it as, for example, "Password required invalid data secure edit text with autofill menu". The phrase log stayed empty or held only the autofill hint, for the probe's password field too. The password probe, sign-in password field and both `FM-N02` tests are tagged `FM-VOICEOVER-PASSWORD-UNLOGGED`, and the sign-in email field is checked in its own test. `FM-N04` heard the saved message in one hosted run of four. In the others VoiceOver logged nothing after Enter while the status paragraph held the message and focus stayed on Continue, and the probe's submit button, which fills its status the same way, was announced, so the test carries `FM-VOICEOVER-STATUS-UNSPOKEN`. NVDA announces the message.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks that the sign-in field borders, the submit button edge and the focus rings of both fields, the show password button, the submit button and the link each contrast at least 3:1 with the page.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). USWDS ships no validation or submission for these forms, so 3.3.1, 3.3.3, 3.3.4, 3.3.7 and 4.1.3 are `consumer-example`, as is 2.4.11 for the sticky header. The fields ask for the user's own name, address and credentials, so 1.3.5 is `component`. The collections' layout at 320px wide is left to other checks, so 1.4.10 is partly tested. A passing test establishes only its named scenario, never a whole criterion.
