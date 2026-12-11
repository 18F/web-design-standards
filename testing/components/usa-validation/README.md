# usa-validation accessibility tests

Vitest and Playwright tests against the real `usa-validation` Twig templates and compiled USWDS assets, in the shipped default (code input) and textarea (comment) stories and consumer review and hint examples. They check the fieldset, requirement list and label structure, each requirement's status in its item name, the field's description with and without a consumer hint, the polite status written after typing pauses and after leaving the field, the requirement and button wording, keyboard, mouse and touch submission with pointer cancellation, context changes, target size, focus rings, text, border and check mark contrast, forced colors, the sticky header example, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "validation/*"
```

This builds unchanged USWDS source, then runs every `validation/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "validation/chromium" -t VL-L01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-A01` axe reports no violations in each story before typing and with every requirement met, on the sticky header and hint examples, and on the review example's form and review step. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-C01` the legend, heading and label show before typing and name the code or the comment. `VL-C02` each requirement shows before typing and says what the value needs. Both are `reviewed-copy`, with controls for a hidden legend and a hidden requirement list. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-E01` each unmet requirement stays listed and its item is named incomplete. `VL-E02` meeting every requirement names each complete and deleting the text reverts them. `VL-E03` the review example shows the code for review, keeps it for correction and sends it only on Send code. Controls for a list that checks every item, one that ignores typing and a form that sends on Submit code. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-K01` Tab and Shift+Tab move from the field to the button and out of the form. `VL-K02` Enter and Space on the button each submit once. `VL-K03` Enter in the code field submits once. `VL-K04` Enter in the comment field starts a new line. `VL-K05` and `VL-K06` focusing and typing do not submit, navigate or move focus. A control per check. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-L01` one key updates the list at once and the status 1000 ms later, keeping focus. `VL-L02` several keys write the status once, after typing pauses. `VL-L03` Tab from the field rewrites the status at most once and moves focus to the button. Negative controls for a status written at once, a status written twice after typing pauses and a comment status written twice after Tab, and a positive one for a status written once after typing pauses. |
| `markup.unit.test.mjs` | `unit` | `VL-M01-template`, `VL-M01` and `VL-M01-consumer` the Twig markup, each rendered response and the composed review, hint and sticky header pages have valid structure and unique IDs, with controls for an input with duplicate attributes, a duplicate ID, invalid nesting, a missing closing tag and an example rendered twice. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-M01-consumer` the live page keeps valid structure and unique IDs after USWDS adds the status, and during review, with a control for a duplicated status ID. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `VL-N01` Tab into the field announces its label and an edit role. `VL-N02` typing one character speaks each requirement's status once after the pause, keeping focus. |
| `speech.unit.test.mjs` | `unit` | `VL-N01` and `VL-N02` controls for the label and status summary parsers the native test uses; the edit role parser's controls are in the character count suite. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-O01` the legend, heading, requirements, label, field and button are read in the order they are painted, with a control for a button painted above the requirements. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-P01` a mouse press submits nothing until release on the button, and a release away cancels. `VL-P02` and `VL-P02-narrow` the field and button are at least 24px or spaced apart. `VL-P03` the field and button names contain their visible label and text. Controls for a submission on mousedown, an undersized button and names without their visible text. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-R01` the form fits at 320px before typing and with every requirement met. `VL-R02` text spacing keeps every text and the button's value readable. Controls for a field wider than the viewport and a button too narrow for its value, with and without spacing. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-S01` the legend names a group holding the heading, list, labeled field and button. `VL-S02` each item names its status for the typed value. `VL-S03` in the hint example, the field's description keeps the consumer's hint before and after typing. `VL-S04` the description reads each status once typing pauses. `VL-S05` the button's name names nothing the form does not collect. `VL-S06` the field is a textbox named by its label. Negative controls for `VL-S01`, `VL-S02`, `VL-S04`, `VL-S05` and `VL-S06`, and a positive one for `VL-S03`. |
| `semantics.chromium.test.mjs` | `chromium` | `VL-S07` the accessibility tree exposes the status as a polite, atomic live region before and after typing, with controls for a status without `aria-live` or `aria-atomic`. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `VL-T01` a tap focuses the field and a tap on the button submits once, and the form fits in portrait and landscape, with controls for a submission on touch start and clipped requirement items. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `VL-T02` a touch press submits nothing until release on the button, and moving off before release cancels, with a control for a submission on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-V01` keyboard focus paints a ring on the field and the button. `VL-V02` both rings reach 3:1. `VL-V03` the form's text and the button's idle, hovered and pressed text reach 4.5:1. `VL-V04` typed text reaches 4.5:1. `VL-V05` a met requirement shows a check mark at 3:1 and an unmet one shows none. `VL-V06` the field border and the button reach 3:1 with the page. A control per check. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-V07` forced colors keep the check mark beside each met requirement. `VL-V08` forced colors keep the field border, the button edge and its text visible. `VL-V09` forced colors keep a focus ring on the field and the button. A control per check. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `VL-V10` the focused field and button stay visible below the sticky header, with a control for a header that fills the viewport. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | Installed light and dark palettes, in separate tests for each story and palette: `VL-W01` keep the field border and button edges visible, and the check mark beside each met requirement; `VL-W02` keep the button text at 4.5:1; `VL-W03` keep keyboard focus visible on the field and the button. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `VL-Z01` and `VL-Z02` the form fits and submits by keyboard from 125% to 200% and at 400% browser zoom, with a fit control at each. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openValidation` fixture. |
| `fixture.mjs` | The validation page server, its variants, the review and hint examples with the hint's id and text, and the CLI entry. |
| `validation.mjs` | The two fields and their requirements, the 1000 ms status pause, locators, the item names and summary USWDS writes, the state reader, typing helpers, status write and submission recording. |
| `paint.mjs` | The focus ring, check mark and boundary checks, and their forced colors form, shared by the visual and Windows high contrast tests. |
| `fit.mjs` | The form fit check, including the submit button's value. |
| `speech.mjs` | The spoken-text parsers for the field's label and the status summary; the native test takes the edit role parser, `speaksEditRole`, from `#support/native/speech.mjs`. |
| `zoom.mjs` | The zoom driver: `openZoomedValidation`, `expectActualZoom` and `expectZoomUnchanged`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template for each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default` (`usa-validation.twig`, a code input with an uppercase and a number requirement) and `textarea` (`usa-validation--textarea.twig`, a comment that cannot be empty).
- Integrations: `review` wraps the unchanged default form in a consumer review step. Submit code shows the code under a "Review code" heading and sends nothing; Edit code returns to the field; Send code records the submission and writes a receipt to a `role="status"` paragraph. `hint` adds a `usa-hint` below the code label, "Find the code on the letter we sent you.", and ties it to the field with `aria-describedby="code-hint"` before the page script runs, so a lost relationship fails.
- Submissions: the forms have no `action`, so a consumer script records each submission's fields instead of letting the page navigate.
- Query parameters: `layout=sticky` places the rendering below a sticky "Code form" heading.
- Sentinels: the "Before validation examples" and "After validation examples" buttons sit before and after the example.

## Notes

### Status timing

`packages/uswds-core/src/js/utils/validate-input.js` marks the requirement items at once and writes the screen-reader summary 1000 ms later. `packages/usa-validation/src/index.js` runs it on both `input` and `change`, so leaving a changed field writes the summary again. Tests that check that timing pause the Playwright clock before navigation and advance it themselves. Layout, paint, pointer, touch and zoom checks type on the real clock and wait until the status reads the summary for the typed value, so they measure the list in its final state.

### Fit checks

The requirements heading has a line height of 0.9, so the box of its text reaches about 4px above and below its own box though nothing clips it. `fit.mjs` therefore uses `expectBlockTextFits` from `#support/layout.mjs`, which allows that and still rejects clipped, hidden or overlapping text. The submit button is an `<input type="submit">`, whose value has no text node to measure, so the fit check sets the value in the button's own font and spacing and compares its width with the button's content box.

### Sticky header

Browsers scroll a focused text field only until its caret shows, so after Tab the field can extend past the bottom of the viewport: in Firefox the code field ends 14px below it, and the 160px comment field is not scrolled at all. `VL-V10` therefore requires the field's top edge on screen and uncovered, and the whole submit button.

### Behavior not registered as a known issue

Observed in `packages/usa-validation/src/index.js` and `packages/uswds-core/src/js/utils/validate-input.js`:

- The status span is `usa-sr-only` and starts empty, so it says nothing until the first input.
- In the shipped stories the field's description names no requirement before typing. The requirements still reach the field: the legend names a group holding the list and the field (`VL-S01`), the list is read before the field (`VL-O01`), the field gets `aria-controls` naming the list, and once typing pauses the description reads every requirement's status (`VL-S04`). The defect is that USWDS replaces a description the markup gives, which the hint example shows (`VL-HINT-RELATION-MISSING`).
- Leaving a changed field fires `change`, which writes the current summary once more with the same text. `VL-L03` accepts that one rewrite; the second one the code field's two validators add belongs to `VL-STATUS-REPEATED`.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `VL-STATUS-REPEATED` | USWDS defect | every environment | `VL-L02`, `VL-L03` (default) |
| `VL-STATUS-SPOKEN-TWICE` | USWDS defect | `windows-nvda` | `VL-N02` |
| `VL-HINT-RELATION-MISSING` | USWDS defect | every environment | `VL-S03` |
| `VL-REQUIREMENT-GLYPH-FORCED-COLORS` | USWDS defect | `firefox` | `VL-V07` |
| `VL-CHECK-MARK-CONTRAST-FORCED-COLORS` | USWDS defect | `windows-contrast` | `VL-W01` (check marks, dark palette) |
| `VL-COMMENT-SUBMIT-MISLABELED` | USWDS defect | every environment | `VL-S05` (textarea) |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `VL-V07`, `VL-V08`, `VL-V09` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project validation/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

The legend ("Enter a code") and the heading ("Code requirements") contain the label's word, so the label parser removes both before looking for the label. `VL-N02` sends one trusted key, "1" in the code field and "x" in the comment field, inside one capture held open for the 1000 ms pause plus reader latency, and expects exactly one whole summary with each requirement's status; the parser counts every summary spoken, so a repeated one fails. The code field's status is written twice with the same text (`VL-STATUS-REPEATED`).

In the first hosted run, VoiceOver spoke the summary once in both stories. NVDA spoke it twice in both, as "x. Cannot be empty status complete.. Cannot be empty status complete.", though the comment field's one validator writes it once. The status span is a polite, atomic live region and also the field's `aria-describedby`. NVDA spoke the character count's status, a polite region that is neither atomic nor a description, once, in the same kind of capture. That control differs in both ways and no plain HTML probe has run, so the cause, and with it the kind, is inferred. If NVDA reads an atomic polite span that describes no field twice too, the entry is a platform gap, not a USWDS defect. `VL-STATUS-SPOKEN-TWICE` switches off `VL-N02` in NVDA.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test opens one story under one palette, applies, checks and restores the palette and waits for the browser to follow it. One test checks the field border and the button edge, one the button text, one the focus rings on the field and the button, and another the check mark beside each met requirement, which Chromium keeps in forced colors in its fixed blue, so it can fail in the dark palette while the others still run.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The validation has no media, links, time limits or sign-in, so those criteria are `not-triggered`. 1.3.1 counts the hint example, where a hint the site ties to the field must survive the page script; 3.3.2 rests on the legend, heading, label and requirements being shown and worded before typing, since the shipped stories group the requirements with the field rather than describe it with them. The spoken summary counts under 4.1.3 alone, since a status a screen reader reads twice is a status message defect, not an identification or text alternative one. The sticky header and the review step are consumer examples, so 2.4.11 and 3.3.4 are `consumer-example`, and the single-tap check runs only on emulated phones, so 2.5.1 is `device-emulation`. A passing test establishes only its named scenario, never a whole criterion.
