# usa-radio accessibility tests

Vitest and Playwright tests against the real `usa-radio` Twig templates and compiled USWDS assets, in the shipped default, tile, disabled, `aria-disabled` and unselected stories and in consumer examples. They check names, legends, states and markup, keyboard, pointer and touch operation, required-choice errors and a live selection status, circular focus rings, contrast and the selected dot in the default and inverse themes, reflow at 320px, with text spacing and at browser and text-only zoom, right-to-left pages, motion, forced colors, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "radio/*"
```

This builds unchanged USWDS source, then runs every `radio/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "radio/chromium" -t RB-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-A01` axe reports no violations in every shipped story. `RB-A02` axe again after keyboard selection, with the hint, before submission, while the required error is shown, after correction, during purchase review and confirmation and after the status updates, with an unnamed radio control. `RB-A03` default and tile groups on one page. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-C01` every shipped story keeps its selection instruction and historical-figure names. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-E01` required instructions and hint. `RB-E02` submitting without a selection identifies the error and its fix. `RB-E03` selecting with Space clears the error and permits submission. `RB-E04` purchase review and correction come before confirmation. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-K01` Tab and Shift+Tab enter the selected radio and leave the group. `RB-K02` all four arrow keys move the sole selection between enabled radios. `RB-K03` arrow keys wrap past the disabled last radio. `RB-K04` Space selects an unselected radio but cannot clear it. `RB-K05` Tab and Shift+Tab leave an unselected group unselected. `RB-K06` focus and selection keep the page context and open no window, with controls for transient, `noopener` and new-window links and a same-URL history entry. `RB-K07` Tab and Shift+Tab skip an all-disabled group. `RB-K08` Space and arrow keys leave an `aria-disabled` group unchanged. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-L01` a selection updates the consumer live status without moving focus. |
| `markup.unit.test.mjs` | `unit` | `RB-M01-template` the raw Twig output, `RB-M01` each rendered response and `RB-M01-consumer` the composed consumer pages have valid structure and unique IDs, alone and with two groups on one page, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `RB-N00` and `RB-N00-entry` prerequisites: arrow keys and Space reach a plain HTML radio group through the screen reader. `RB-N01` Tab announces the selected radio. `RB-N02` arrow keys move and announce the selection. `RB-N03` Space selects in an unselected group. `RB-N04` Space keeps the selected radio selected. `RB-N05` browse navigation reads a disabled radio. `RB-N06` an `aria-disabled` radio is announced unavailable and keeps its selection. `RB-N07` the legend is read before the options. `RB-N08` the tile description is spoken. `RB-N09` to `RB-N11` the consumer hint, error, recovery and required instructions. `RB-N12` the status is announced without moving focus. |
| `speech.unit.test.mjs` | `unit` | `RB-N01`, `RB-N03` and `RB-N05` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-O01` every legend precedes its labels and descriptions without author CSS. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-P01` label targets are at least 24px or spaced apart. `RB-P02` a label click selects only its radio. `RB-P03` natively disabled and `RB-P05` `aria-disabled` radios ignore label clicks. `RB-P04` moving off the label before release cancels activation. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-R01` labels fit and arrow selection works at 320px, with a tile description control. `RB-R02` text spacing keeps labels and keyboard selection. `RB-R03` and `RB-R04` the legend, hint and error fit at 320px and with text spacing. `RB-R05` right-to-left labels fit without horizontal scrolling and indicators stay clear of label text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-S01` to `RB-S03` names, legends, label targets and initial states without a mixed state in every shipped story. `RB-S04` the tile name includes its description. `RB-S05` every fieldset holds one complete group. `RB-S06` two groups on one page keep their IDs, references and selections apart. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `RB-T01` rotation keeps selection and readable, usable controls. `RB-T02` a single-finger tap selects only its radio. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `RB-T03` a touch press selects nothing until release inside the label, and sliding off the label cancels activation. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-V01` and `RB-V01-disabled` painted circular focus rings on enabled and `aria-disabled` radios. `RB-V02` text contrast. `RB-V03` boundary and selected dot contrast. `RB-V04` and `RB-V04-disabled` a distinct circular dot on every selected radio. `RB-V08` hint and error contrast. `RB-V10` disabled lightness. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-V12` focused radios stay below the sticky header. `RB-V13` right-to-left focus stays in view without horizontal scrolling. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-V05` emulated forced colors keep each selected radio, its dot and focus painted. `RB-V09` they keep focus painted after Tab and each arrow key and the selected dot distinct. |
| `visual-motion.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-V11` no state runs an animation or long transition. |
| `visual-themes.test.mjs` | `chromium`, `firefox`, `webkit` | `RB-V06` text, indicators and focus stay readable in the inverse theme. `RB-V07` focus ring contrast on selected and unselected radios in the default and inverse themes. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `RB-W01` installed light and dark palettes keep the circle, selected dot and keyboard focus visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `RB-Z01` labels fit and keyboard selection works from 125% to 200% browser zoom, and the legend, hint and error fit and the error is correctable at 200%. `RB-Z02` the same at 400%. |
| `text-zoom.firefox.test.mjs` | `firefox` | `RB-Z03` Firefox text-only zoom at 200% doubles text in the same viewport, and labels, legend, hint and error still fit, with a fit control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openRadio` fixture. |
| `fixture.mjs` | The radio page server, its variants and integrations, raw Twig markup for the unit tests and the CLI entry. |
| `example.mjs` | The shipped example's legend, labels, description and IDs, and radio locators. |
| `paint.mjs` | Pixel crops of circles, selected dots and focus rings, and the boundary, selected dot, focus paint, ring contrast and text contrast checks. |
| `fit.mjs` | The label and text block fit checks and the indicator overlap check. |
| `speech.mjs` | The spoken-text parsers for radio speech, spoken state, entry and browse speech. |
| `zoom.mjs` | The zoom driver: `openZoomedRadio` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |
| `themes.scss` | The inverse theme: the `radio-colors("green-80", "green-warm-10v")` mixin example. |

## Fixtures

`fixture.mjs` renders the upstream Twig files, chosen with the `variant` query parameter (default `default`), and serves freshly compiled USWDS assets from localhost. Fixtures never repair product behavior.

- Variants: `default`, `tile`, `disabled`, `disabled-tile`, `aria-disabled`, `aria-disabled-tile`, `unselected` and `unselected-tile`. Upstream calls the unselected story "Indeterminate", but radios have no mixed state: the Twig parameter only removes the initial checked value. The tile description keeps the upstream markup, including its `usa-checkbox__label-description` class.
- Integrations: consumer-owned behavior on top of the unchanged template. `hint` adds a `usa-hint` description. `validation` adds a required group with a scripted error and recovery. `transaction` is a purchase form with a review step. `status` announces each change through a `role="status"` message fetched from `/selection-status`. `pair` puts the default and tile groups on one page, each with its own hint.
- Query parameters: `theme=inverse` loads `themes.scss`. `layout=sticky` places the example below a sticky page header. `/native-prerequisite` serves an unstyled plain HTML radio group for the screen reader prerequisites, unselected with `unselected=1`.
- Sentinels: the "Before radios" and "After radios" buttons (`#before-radio`, `#after-radio`) sit before and after `#radio-example`.

## Notes

### Theme matrix

Visual checks read screenshot pixels during the test; there are no saved baselines. The theme matrix is the compiled default and the inverse theme, each with the default and tile variants. Arbitrary consumer Sass settings and layouts are outside it.

### Circular geometry

Radio pixel checks respect circular geometry and have their own negative controls: a checkbox's square edges or check mark cannot prove a radio dot is visible. `aria-disabled` arrow checks measure the ring on whichever option receives or retains focus, without requiring selection to change, and seed the middle option as selected so every direction is meaningful.

### Project checks

`RB-K03` checks the informative APG wrapping pattern: arrow keys wrap from the last enabled option to the first and back, past a disabled last option. It maps only to the `APG-RADIO` row (profile `project`) in `requirements.csv`, not to any WCAG criterion, so its failure is not a WCAG keyboard failure. `RB-K06` counts requests for new windows on focus and change, and counting blocked requests is a project expectation, not a WCAG failure on its own. The tile description is a `span`, not a paragraph, so paragraph spacing belongs to consuming content. Requiring explicit closing tags is a project convention where HTML permits omission.

### Example scope

The copy checks protect the documented historical-figure example, not arbitrary application wording. The consumer tests cover those example integrations, not arbitrary purchasing or validation code. Touch tests use device emulation and do not establish behavior on physical devices.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `RB-ARIA-DISABLED` | USWDS defect | every environment | `RB-K08`, `RB-N06`, `RB-P05` |
| `RB-INVERSE-ERROR-CONTRAST` | USWDS defect | every environment | `RB-V08` |
| `RB-INVERSE-HINT-CONTRAST` | USWDS defect | every environment | `RB-V08` |
| `RB-RTL-OFFSCREEN-INPUT` | USWDS defect | every environment | `RB-R05`, `RB-V13` |
| `RB-TILE-FOCUS-CONTRAST` | USWDS defect | every environment | `RB-V07` |
| `RB-WEBKIT-WRAP` | Platform limitation | `webkit` | `RB-K03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `RB-V05`, `RB-V09` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project radio/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each test asserts the command's speech and the DOM state together. The `RB-N00` prerequisites send trusted arrow keys to a plain HTML radio group through the screen reader, so group-boundary behavior cannot be mistaken for a key delivery failure, and `RB-N00-entry` does the same for the unchecked-to-selected Space transition. For Space on an already identified radio, the test requires name and role on entry, trusted key delivery with focus retained on the same control, then an explicit spoken selected state. Entry does not require VoiceOver to say "unselected", and absent words are never parsed as a spoken state; the DOM asserts the unchecked value instead.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners. Each test applies the installed `hcwhite.theme` or `hcblack.theme` palette through Windows APIs, requires forced colors and exact agreement between the OS palette and the browser's `Canvas` and `CanvasText`, then checks the circle, selected dot and focus pixels without browser forced-color emulation, and restores the saved desktop settings. A setup timeout is an environment problem, not a component bug.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The hint, required error, purchase review, live status and sticky header are consumer examples, so 2.4.11, 3.3.1, 3.3.3, 3.3.4 and 4.1.3 are `consumer-example`. Orientation and pointer gestures use touch emulation, so 1.3.4 and 2.5.1 are `device-emulation`. `APG-RADIO` is a project expectation, not a WCAG criterion. 4.1.1 is `standard-interpretation`: the W3C's errata record it as satisfied for HTML, so no test counts toward it; `HTML-VALID` is the project's own row for the `html-validate` checks of the raw template output, before a DOM parser can repair it. A passing test establishes only its named scenario, never a whole criterion. Sources: [W3C radio pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), [USWDS radio checklist](https://designsystem.digital.gov/components/radio-buttons/accessibility-tests/).
