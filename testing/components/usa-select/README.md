# usa-select accessibility tests

Vitest and Playwright tests against the real `usa-select` Twig template, the upstream multiple selection test pattern and compiled USWDS assets, in the shipped `default`, `disabled`, `aria-disabled` and `multiple` stories and in consumer examples. They check the label, the combo box and list box roles and selected states, type-ahead and list keys, clicks, taps and their cancellation, target size, focus rings, text, border and arrow contrast, forced colors, reflow at 320px, with text spacing and at browser zoom up to 400% with each option's whole text, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "select/*"
```

This builds unchanged USWDS source, then runs every `select/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "select/chromium" -t SL-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-A01` axe reports no violations in the default, disabled and `aria-disabled` stories, with a control for an unnamed select. `SL-A02` none after a keyboard choice, in the multiple story, in the sticky header and card examples, and during review and after confirming. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-E01` the consumer review form shows the option chosen with the keyboard, lets it be changed and records it only on confirmation, with a control for a form that records before review. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-K01` Tab and Shift+Tab order with no trap, for the single and multiple selects. `SL-K02` typing a letter chooses in place with one change event, focus kept, the options closed and no context change, with a transient window control. `SL-K03` and `SL-K04` the disabled select is skipped and the `aria-disabled` one stays reachable. `SL-K05` arrow keys choose in the list and Shift with an arrow extends the choice. `SL-K06` no context change on focus, with a transient window control. |
| `markup.unit.test.mjs` | `unit` | `SL-M01-template` and `SL-M01` the Twig markup and each rendered response, and `SL-M01-consumer` the composed consumer pages, have valid nesting, closing tags, allowed attribute values and unique attributes and IDs, with a control per validator rule. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-M01-consumer` the page stays valid during review, with a duplicated ID control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SL-N00` prerequisite: a letter key reaches a plain HTML select as a trusted key. `SL-N01` Tab announces the label, the select role and the chosen option. `SL-N02` typing a letter announces the newly chosen option while focus stays. `SL-N03` Tab to the multiple select announces the label and a list role. `SL-N04` the `aria-disabled` select is announced unavailable. |
| `speech.unit.test.mjs` | `unit` | `SL-N01`, `SL-N03` and `SL-N04` controls for the role parsers and the select speech check the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-O01` label and select, label and list, and label, select and review button are read in the order they are painted, with a control for a label painted below its select. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-P01` the select holds an uncovered 24 by 24 square, with a short select control. `SL-P02` each option of the list is at least 24px or spaced apart. `SL-P03` a press on the select released elsewhere keeps the choice, with a control for a select that chooses on press. `SL-P04` click, Control-click and Shift-click in the list. `SL-P05` clicking the disabled select changes nothing. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-R01` the label, the select and the chosen option fit at 320px, with controls for a clipped label, a select past the right edge and a select too narrow for its option. `SL-R02` the label, the list and each option's whole text fit at 320px. `SL-R03` text spacing keeps the label, the chosen option and each option readable, with a clipping control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-S01` the visible label names the select. `SL-S02` and `SL-S02-multiple` the combo box or list box role with its options and selected state. `SL-S03` a typed letter moves the selected state. `SL-S04` and `SL-S05` disabled state. `SL-S06` typing leaves an `aria-disabled` select unchanged. `SL-S07` each option added to the list's choice is exposed as selected. |
| `semantics.chromium.test.mjs` | `chromium` | `SL-S08` Chromium's accessibility tree holds the combo box collapsed, then expanded while its options are open, the list box that allows several choices, and the disabled and `aria-disabled` states, with a control for a hidden select. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `SL-T02` a tap focuses the select without changing it, and it fits a phone in portrait and landscape, with a clipped label control. `SL-T03` a tap selects the option of the list it lands on, and the list fits in portrait and landscape, with a control for a list that drops the tapped option. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `SL-T01` a touch press on the select or on an option of the list that slides off changes nothing, with a control for a list that chooses on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `SL-V01` and `SL-V02` a painted focus ring and the border and ring contrast. `SL-V03` label, chosen value and option contrast. `SL-V04` the text keeps its contrast while focused. `SL-V05` arrow contrast. `SL-V06` disabled lightness. `SL-V07` border, ring and arrow under emulated forced colors, and `SL-V04` there too. `SL-V08` the `aria-disabled` focus ring. `SL-V09` the focused select stays below the sticky header. Each has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SL-W01` installed light and dark palettes keep the border, focus ring, arrow and chosen value visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SL-Z01` and `SL-Z02` the label, the select and each option's text fit and keys choose from 125% to 200% and at 400% browser zoom, with fit controls. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openSelect` fixture. |
| `fixture.mjs` | The select page server, its variants and integrations, the native prerequisite page, and the CLI entry. |
| `select.mjs` | The select's ID, label and option texts, the state reader, the change recorder, the Tab helper and the point and click on one option of the list. |
| `paint.mjs` | The focused text check, read from screenshots before and after focus, the arrow contrast check and the colors a disabled select can change. |
| `fit.mjs` | The label and select fit check, and the check that each option shown has room for its whole text. |
| `speech.mjs` | The spoken-text parsers for the select and list roles and the select speech check for label, role, value, expanded and unavailable states. |
| `zoom.mjs` | The zoom driver: `openZoomedSelect` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). The `multiple` story renders the upstream `usa-select--multiple.twig` test pattern, which holds the long option. Fixtures never repair product behavior.

- Variants: `default`, `disabled`, `aria-disabled` and `multiple`.
- Integrations: `review` wraps the shipped select in a consumer request form with a review step that records confirmed choices instead of sending them.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Native prerequisite: `/native-prerequisite` serves a plain HTML select without USWDS assets.
- Sentinels: the "Before selects" and "After selects" buttons sit before and after the example.

## Notes

### Native key map

USWDS restyles the select with `appearance: none` and ships no JavaScript for it, so every key the closed select takes comes from the browser and the platform. Measured with Playwright:

- Linux, Chromium, Firefox and WebKit: ArrowDown and ArrowUp change the closed select in place with one change event each, and Home and End do so in Chromium and Firefox.
- macOS, Chromium and Firefox: arrow keys open the platform options popup, which a headless page cannot drive. In Chromium on macOS, Escape leaves that popup open.
- Linux: Chromium's Escape commits the option highlighted in the popup, Firefox headless stays in `:open` after Escape, and WebKit treats Alt+ArrowDown as ArrowDown and does nothing on Space.

A check on these keys would test the platform rather than the component, and would pass on one operating system only, so there is none. Typing a letter chooses the next option starting with it in place on every engine on Linux and macOS, so `SL-K02`, `SL-S03`, `SL-E01` and the native checks use type-ahead. `SL-S08` opens the popup with a click and closes it with a click at the page corner, which behaves the same on Linux and macOS.

In the list that allows several choices, ArrowDown, Shift+ArrowDown, Home and End behave the same in every engine on Linux and macOS, so `SL-K05` and `SL-Z01` use them. Moving past an option without choosing it does not: Chromium uses Control on Linux and Command on macOS, Firefox Control on both, and WebKit Control then Space on Linux and nothing on macOS, so no check uses it.

### Lanes without tests

- Status (`L`): the select sends no status messages. The chosen option is its value, which screen readers read from the select itself, so 4.1.3 is `not-triggered`. The review example's receipt is consumer content.
- Copy (`C`): the story's label, "Dropdown label", and its options are placeholder text that each site replaces, so no reviewed wording guards them and 2.4.6 leaves the wording to each site (`shared`).
- Errors (`E`): the select ships no error state. Every option it lists is a valid choice, and an error a site adds belongs to that site's form, so 3.3.1 and 3.3.3 are `not-triggered` and `SL-E01` covers only the review form.

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior. A tap on the single select only focuses it in both: the options popup it opens on a phone belongs to the browser and the page cannot reach it, so no touch check chooses from it.

### Behavior not registered as a known issue

Observed in `packages/usa-select/src/styles/_usa-select.scss`, the upstream templates and the browsers' own list control:

- The selected option highlight in the list is the browser's, since `.usa-select` sets no style for selected options. Against the white fill it measures 1.57:1 unfocused and 5.37:1 focused in Chromium, 1.14:1 and 2.94:1 in Firefox, and 1.41:1 in WebKit. Its appearance is set by the browser and not modified by USWDS, so it falls under the user agent exception and 1.4.1 is partly tested.
- A mouse press on an option of the list selects it while the button is down in Chromium, Firefox and WebKit on Linux and macOS, and releasing outside the list keeps it. Firefox fires change on release, Chromium and WebKit fire none. This is the browsers' own list control, so 2.5.2 is partly tested.
- A second tap on another option of the list adds it on the emulated Pixel 7 and replaces the choice on the emulated iPhone 13. `SL-T03` asserts only that the tapped option is selected.
- The multiple story sets `size="0"`. The html-validate metadata allows it and browsers treat it as no size, so the markup check accepts it and still rejects a negative or non-numeric size.
- The multiple test pattern repeats the values `value1` to `value3`, so two options submit the same value. No validator rule covers repeated option values and a screen reader reads each option's text, not its value, so this affects only the submitted data.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SL-ARIA-DISABLED` | USWDS defect | every environment | `SL-S06` |
| `SL-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `SL-V06` |
| `SL-FOCUS-HIDDEN-FORCED-COLORS` | USWDS defect | `firefox` | `SL-V04`, `SL-V07` |
| `SL-LONG-OPTION-CUT` | USWDS defect | every environment | `SL-R02`, `SL-R03`, `SL-Z01`, `SL-Z02` |
| `SL-OPTION-TARGET-SIZE` | USWDS defect | `chromium`, `webkit` | `SL-P02` |
| `SL-VOICEOVER-TYPEAHEAD-SILENT` | Platform limitation | `macos-voiceover` | `SL-N00`, `SL-N02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SL-V04`, `SL-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project select/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

A screen reader may take a letter key as a navigation command, so `SL-N00` and `SL-N02` call `reader.passNextKey` before the letter and prove one trusted keydown reached the select. The recorder keeps only that letter, since Guidepup's NVDA capture presses Control before each command to stop speech, and the letter is held in one capture for three seconds, since a reader may announce the new choice after a pause of its own. VoiceOver spoke nothing for the plain probe's new choice either, so `SL-VOICEOVER-TYPEAHEAD-SILENT` switches off `SL-N00` and `SL-N02` in VoiceOver; NVDA announces the choice. The long option's text holds the word "box", so the role parsers remove the label and every option text before they look for a role. NVDA says "combo box" and VoiceOver "pop up button" for the select, and "list" or "list box" for the list. The NVDA and VoiceOver phrasing is unverified until the first hosted run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the border and focus ring, the arrow the browser draws, and that the chosen value keeps its contrast while focused. Under a palette the browser's arrow sits on a button face of its own, so the arrow is the color with the most contrast against the fill among those painted more than a few times.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The select holds no wrong choice and sends no status messages, so 3.3.1, 3.3.3 and 4.1.3 are `not-triggered`. A visible label is the only instruction the list needs, since it uses the browser's own selection keys and clicks, so 3.3.2 is `component`. The selected option highlight and a mouse press in the list belong to the browser, and the options popup cannot be driven from the page, so 1.4.1, 2.5.2 and 3.2.2 are partly tested. The label is placeholder text, so 2.4.6 is `shared` and leaves the wording to each site. The sticky header and the review form are consumer examples, so 2.4.11 and 3.3.4 are `consumer-example`. A passing test establishes only its named scenario, never a whole criterion.
