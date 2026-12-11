# usa-text-input accessibility tests

Vitest and Playwright tests against the real `usa-input` Twig templates and compiled USWDS assets, in the shipped `default`, `disabled`, `aria-disabled`, `error` and `showcase` stories, in the documented success state and narrowest width class, and in consumer examples. They check how each label and error message reaches its text input or textarea, typing and new lines, keyboard and pointer use, focus rings, contrast, the error and success cues and forced colors, error identification, suggestion and review in a consumer form and the alerts it inserts, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "text-input/*"
```

This builds unchanged USWDS source, then runs every `text-input/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "text-input/chromium" -t TI-E03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-A01` axe reports no violations in every story and option, with text typed in the default, error, success and narrowest fields, in the sticky header and card examples, and in the review example with the errors shown and during review. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-C01` the labels and error messages carry the shipped wording in the default, error and showcase stories. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-E01` submitting the review form blank shows a linked error on each field and moves focus to the first. `TI-E02` each error names its field, asks for a letter or number and clears once the field holds one. `TI-E03` a blank field is blocked, then the text is reviewed, corrected and sent only on request. Controls for `TI-E01` and `TI-E03`. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `TI-W01` installed light and dark palettes keep both field borders and focus rings visible in the default, error and success states, and keep the error message, bold label and thicker borders. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-K01` Tab and Shift+Tab order with no trap in the default, error, showcase and success renderings, and `TI-K02` the same once both fields hold text, in the default, error and success renderings. `TI-K03` typing fills each field and Enter starts a new line only in the textarea. `TI-K04` and `TI-K05` the disabled fields are skipped and the `aria-disabled` fields stay reachable. `TI-K06` and `TI-K07` no context change on focus or on typing, including in the review form, each with a control. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-M01` the review page keeps valid structure and unique IDs with the errors shown and during review, with a control for a duplicated error message ID. |
| `markup.unit.test.mjs` | `unit` | `TI-M01` the Twig markup, each rendered response and the review, sticky header and card pages have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule and one for an example rendered twice. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-P01` each field that is not disabled holds an uncovered 24 by 24 square, including with the narrowest width class. `TI-P02` a mouse press on either field that moves off only moves focus to it. Each has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-O01` each label, then its error message when shown, then its field are read in the order they are painted, with a control for an error message painted below its field. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-R01` labels, error messages and fields fit at 320px, in the default and error stories with the typed text inside each field and painted, and with the narrowest width class (labels and fields), in the showcase and in the review example, with controls for typed text indented out of its field or wider than it, a clipped label and an error message past the right edge. `TI-R02` text spacing keeps every label and error message fully visible, and the typed text inside each field in the default and error stories, with a control for a fixed-height error message. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TI-Z01` and `TI-Z02` labels, error messages and fields fit, with the typed text inside each field and painted, from 125% to 200% and at 400% browser zoom, with fit controls, one for typed text indented out of its field. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `TI-N00` prerequisite on a plain HTML probe: two alerts inserted at once are both announced while focus stays on their button. `TI-N01` Tab to each field announces its label and an edit role. `TI-N02` returning to the filled input announces its text once. `TI-N03` each `aria-disabled` field is announced as unavailable. `TI-N04` each field in the error story is announced with its error message. `TI-N05` Enter in the blank review form announces the inserted error while focus stays in the input. |
| `semantics.chromium.test.mjs` | `chromium` | `TI-S06` the tree Chromium gives screen readers marks the textarea multi-line and the input single-line. `TI-S07` it marks both fields disabled in the disabled and `aria-disabled` stories. Each has a control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-S01` each field is named by its visible label in every story. `TI-S02` each shipped error message is an alert that describes its field. `TI-S03` both fields are textboxes holding the typed text. `TI-S04` and `TI-S05` disabled state, and the `aria-disabled` fields reject typing. `TI-S08` each field marked successful exposes that state in the accessibility tree. Controls for `TI-S01`, `TI-S02`, `TI-S05` and `TI-S08`. |
| `speech.unit.test.mjs` | `unit` | `TI-N01` to `TI-N05` controls for the field and error speech parsers the native test uses. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-L01` Enter in a blank field of the review form inserts an alert holding its text for each blank field and keeps focus in the field, with a control for an error inserted without the alert role. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `TI-T01` a touch press on either field focuses it only on release inside, and a press on a field or its label that slides off focuses nothing and types nothing, with controls for a field that takes focus or types on touch start. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `TI-T02` a tap focuses each field, and the labels, error messages and fields fit a phone in portrait and landscape with the typed text inside each field and painted, with a control for a clipped label. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TI-V01` and `TI-V02` painted focus rings in the default, error and success states and on the `aria-disabled` fields. `TI-V03` text contrast. `TI-V04` border and ring contrast. `TI-V05` disabled lightness. `TI-V06` and `TI-V07` the error and success states change more than color. `TI-V08` and `TI-V09` the borders, rings and state cues under emulated forced colors. `TI-V10` focused fields stay below the sticky header. Each has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTextInput` fixture. |
| `fields.mjs` | The input and textarea (label, the Tab stop before it and sample text), their error story ids, the shipped error text, the showcase fields and their Tab stops, and the Tab, typing and fill helpers. |
| `fit.mjs` | The label, error message and field fit check, with the typed text check. |
| `fixture.mjs` | The text input page server, its variants, configurations and integration, the review example's error text and the CLI entry. |
| `known-issues.mjs` | The suite's known issues. |
| `paint.mjs` | The border and focus ring contrast of each field, and the checks that the error and success states change the message, label weight or border width, not only color. |
| `speech.mjs` | The spoken-text parser for each field's label, edit role, value, error and unavailable state, and for an inserted error. |
| `zoom.mjs` | The zoom driver: `openZoomedTextInput`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` renders the upstream Twig templates with the state of each shipped story, chosen with the `variant` query parameter. A request without `?variant` renders `default`, the Input story. Fixtures never repair product behavior.

- Variants: `default`, `disabled`, `aria-disabled`, `error` and `showcase`. The showcase renders `usa-input--showcase.twig`, with nine fields in every state.
- Configurations: `success` sets the documented success state no story sets, and `width-2xs` adds the narrowest width class, `usa-input--2xs`, to the default rendering. The story's `focus` state is not a configuration: it only adds `usa-focus`, which paints a fixed ring for the documentation. The showcase's `input-focus` field carries that markup, and `TI-V01` checks the ring real keyboard focus paints.
- Integrations: `review` wraps the shipped default fields in a consumer form that marks them required and, on submit, gives each field with no letter or number the shipped error state with an inserted alert and focuses the first, then shows a review step with Edit and Send, recording submissions instead of navigating.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Sentinels: the "Before text inputs" and "After text inputs" buttons sit before and after the example.
- `/native-prerequisite` serves the bare probe for `TI-N00`: one button that appends two elements with the alert role in one click, without USWDS markup or styles, as the review form's submit inserts both error messages.

## Notes

### Validation belongs to the site

USWDS ships the error markup but no validation and no script for the text input. The review example is the consumer's own form: it decides what is missing, inserts each error as an alert before its field, links it with `aria-describedby`, marks the field invalid and moves focus. `TI-E01` to `TI-E03`, `TI-L01` and `TI-N05` check that form, not USWDS behavior.

### Behavior not registered as a known issue

Observed in `packages/usa-input/src/usa-input.twig` and the input, textarea and form group styles:

- The error story links its message through `aria-describedby` and gives it `role="alert"`, but sets no `aria-invalid`, so NVDA reads the message and no invalid state. VoiceOver reads neither, and `TI-ERROR-DESCRIPTION-MISSING` records the missing message. The review example adds `aria-invalid` itself.
- The labels and "Helpful error message" are placeholder text. `TI-C01` pins them, and whether a site's wording describes its fields is left to the site.
- From the desktop breakpoint `.usa-form-group--error` has a negative left margin, which moves the 4px red error bar 20px left of the form's edge. The test page has 16px of padding, so the 4px bar sits entirely off-screen, from -4px to 0px. The message, bold label and thicker border remain, and `TI-V06` checks them.
- The textarea's resize handle is the browser's own control: `_usa-textarea.scss` sets no `resize`. The textarea scrolls its text without it, so no test drags it.
- After Send in the review example the review section is hidden with focus in it, so focus falls back to the page. The input mask and character count review examples do the same; no test checks where focus goes after Send.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `TI-ARIA-DISABLED` | USWDS defect | every environment | `TI-S05` |
| `TI-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `TI-V05` |
| `TI-ERROR-DESCRIPTION-MISSING` | USWDS defect | `macos-voiceover` | `TI-N04` |
| `TI-SUCCESS-STATE-MISSING` | USWDS defect | every environment | `TI-S08` |
| `TI-VOICEOVER-SECOND-ALERT-ONLY` | Platform limitation | `macos-voiceover` | `TI-N00`, `TI-N05` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `TI-V08`, `TI-V09` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project text-input/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

`TI-N01`, `TI-N03` and `TI-N04` Tab from the sentinel through both fields and check DOM focus, the empty value, the number of error messages and each Tab's speech. `TI-N02` puts the text in the input with an input event, then Shift+Tabs to the sentinel and Tabs back, so the return speech must carry the value on its own, exactly once. `TI-N05` submits the blank review form with Enter and checks that focus stays in the input with both errors shown, so it uses the longer validation test timeout. The shared edit role pattern that `speech.mjs` uses matches NVDA's "edit", which also covers "multi line edit", and VoiceOver's "edit text", "text field" and "text entry area".

In the first hosted run VoiceOver read the error story's input as "Text input label edit text", without the message its `aria-describedby` names, while in the form suite it read hints and errors without `role="alert"` linked the same way. After Enter in the blank review form its phrase log held only "Enter at least one letter or number in Text area label.", the second of the two alerts the submit inserts. `TI-N00` is a plain probe whose button appends two bare alerts in one click, and its log held only the second too, so the error span's markup is not the cause; `TI-VOICEOVER-SECOND-ALERT-ONLY` switches off the probe and `TI-N05` in VoiceOver. NVDA reads both alerts.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then, with the pointer off the fields, checks the border and focus ring of both fields in the default, error and success states and that the error message, bold label and 4px borders remain once the palette replaces the red and green.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The shipped fields ask for generic text, so 1.3.5 is `not-triggered`. USWDS ships the error markup but no validation, and the sticky header and the review form are consumer examples, so 2.4.11, 3.3.1, 3.3.3, 3.3.4 and 4.1.3 are `consumer-example`. The shipped labels and error message are placeholder text, so 2.4.6 is `shared` and leaves the wording to each site. A passing test establishes only its named scenario, never a whole criterion.
