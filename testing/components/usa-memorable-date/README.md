# usa-memorable-date accessibility tests

Vitest and Playwright tests against the real `usa-memorable-date` Twig template and compiled USWDS assets, in the shipped `default`, `disabled` and `aria-disabled` stories and in consumer examples. They check the legend, labels and hints and how they reach each field, type-ahead in the month and typing in the day and year, keyboard and pointer use, focus rings, contrast and forced colors, the autofill purpose of the birth date fields, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "memorable-date/*"
```

This builds unchanged USWDS source, then runs every `memorable-date/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "memorable-date/chromium" -t MM-K03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-A01` axe reports no violations empty and with a date entered, in the disabled and `aria-disabled` stories and in the sticky header and card examples. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-C01` the legend, labels and hints carry the shipped wording. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `MM-W01` installed light and dark palettes keep the field borders and focus rings visible and the focused month painting its value. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-K01` and `MM-K02` Tab and Shift+Tab order with no trap, empty and with a date entered. `MM-K03` typing letters chooses a month in place. `MM-K04` the day and year stop at 2 and 4 digits, with a control for a day without `maxlength`. `MM-K05` and `MM-K06` the disabled fields are skipped and the `aria-disabled` fields stay reachable. `MM-K07` and `MM-K08` no context change on focus or on input, with a control for a day that moves focus to the year. |
| `markup.unit.test.mjs` | `unit` | `MM-M01` the Twig markup, each rendered response and the sticky header and card pages have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule and one for an example rendered twice. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-P01` each field holds an uncovered 24 by 24 square. `MM-P02` clicking a label focuses its field. `MM-P03` each accessible name contains its visible label. `MM-P04` a mouse press on the day or year that moves off only moves focus to it. Each has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-O01` the legend, then each field's label, hint and field are read in the order they are painted, with a control for a field row painted in reverse. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-R01` text and fields fit at 320px, with controls for a field row that does not wrap, a clipped group hint and a group hint past the right edge. `MM-R02` text spacing keeps text and a date entered fully visible, with a control for a fixed-height group hint. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `MM-Z01` and `MM-Z02` text and fields fit with a date entered from 125% to 200% and at 400% browser zoom, with fit controls. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `MM-N01` Tab to each field announces its label, role and own hint, and never the visible group hint. `MM-N02` reading into the group announces the legend as a group before the month. `MM-N03` each `aria-disabled` field is announced as unavailable. |
| `semantics.chromium.test.mjs` | `chromium` | `MM-S08` the tree Chromium gives screen readers exposes the group and field roles and ignores the group hint. `MM-S09` it marks every field disabled in the disabled and `aria-disabled` stories. Each has a control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-S01` the legend names a group holding the three fields. `MM-S02` each field is named by its visible label. `MM-S03` each field is described by its own hint and the group hint is read once. `MM-S04` combobox and textbox roles and values. `MM-S05` and `MM-S06` disabled state, and the `aria-disabled` fields reject typing. `MM-S07` each field names its birth date purpose for autofill. Controls for `MM-S01` to `MM-S03` and `MM-S07`. |
| `speech.unit.test.mjs` | `unit` | `MM-N01` to `MM-N03` controls for the field and legend speech parsers the native test uses. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `MM-T01` a touch press on each label focuses its field only on release inside the label, and a press that slides off focuses nothing. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `MM-T02` a tap on each label focuses its field and the entered date fits a phone in portrait and landscape, with a control for a clipped group hint. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `MM-V01` and `MM-V02` painted focus rings, including on the `aria-disabled` fields. `MM-V03` text contrast. `MM-V04` border and ring contrast. `MM-V05` disabled lightness. `MM-V06` and `MM-V08` the day and year rings and the month ring and focused value under emulated forced colors. `MM-V07` the focused month stays below the sticky header. Each has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openMemorableDate` fixture. |
| `date.mjs` | The legend, group hint, fields (label, hint, role, purpose and sample keys), sentinels, value readers and the Tab and fill helpers. |
| `fit.mjs` | The text and field fit check. |
| `fixture.mjs` | The memorable date page server, its variants and the CLI entry. |
| `known-issues.mjs` | The suite's known issues. |
| `paint.mjs` | The painted value check for the focused month and the border and focus ring contrast of every field. |
| `speech.mjs` | The spoken-text parser for each field's label, role, hint and unavailable state, and for the legend read before the month. |
| `zoom.mjs` | The zoom driver: `openZoomedMemorableDate`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the disabled state of each shipped story, chosen with the `variant` query parameter. A request without `?variant` renders `default`. Fixtures never repair product behavior.

- Variants: `default`, `disabled` and `aria-disabled`.
- Integrations: none. The memorable date ships no script, so there is no consumer form to build.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Sentinels: the "Before memorable dates" and "After memorable dates" buttons sit before and after the example.

## Notes

### One group hint, read once

The visible group hint, "Select a month. Enter 1 or 2 digits for the day and 4 digits for the year.", is `aria-hidden`, and each field carries its own part in a visually hidden hint linked through `aria-describedby`. `MM-S03`, `MM-S08` and `MM-N01` check that each field is described by its own hint and that the group hint is never read. The legend reaches the fields only as the name of the group, so `MM-N02` reads into the group with the screen reader cursor rather than with Tab.

### Month select

Pressing a select opens the browser's own list, which differs by platform and cannot be driven the same way everywhere. Keyboard checks use type-ahead only: typing letters on the focused month chooses a month in place, the same on every platform. No test asserts the keys that open the list or move through it. `MM-P04` presses only the day and year, and `MM-T02` drives only the day and year after its taps.

### Lanes not tested

- Errors (`E`): the memorable date has no error state and ships no validation script.
- Status (`L`): nothing in the memorable date announces a change.

### Behavior not registered as a known issue

Observed in `packages/usa-memorable-date/src/usa-memorable-date.twig`:

- The `aria-disabled` fields stay in the Tab order. That is the intent of `aria-disabled`: a screen reader user can reach each field and hear that it is unavailable. `MM-K06` checks it.
- The year has `minlength="4"`, but the template has no form and USWDS ships no validation, so a shorter year is never reported. A site that validates the date checks it on its own form.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `MM-ARIA-DISABLED` | USWDS defect | every environment | `MM-S06` |
| `MM-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `MM-V05` |
| `MM-PURPOSE-MISSING` | USWDS defect | every environment | `MM-S07` |
| `SL-FOCUS-HIDDEN-FORCED-COLORS` | USWDS defect | `firefox` | `MM-V08` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `MM-V06`, `MM-V08` |

`SL-FOCUS-HIDDEN-FORCED-COLORS` is registered by the select suite: its cause is in `_usa-select.scss`, which the month select shares.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project memorable-date/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

`MM-N01` and `MM-N03` Tab from the sentinel through the three fields and check DOM focus and each Tab's speech. `MM-N02` starts browsing from the sentinel and moves the screen reader cursor item by item until the steps so far have spoken the Month label and then a select role: VoiceOver speaks the field as one item, while NVDA's browse mode reads the visible label, the hidden hint and the select as three lines and does not repeat the select's name on its line. VoiceOver reads a group as one item until the cursor interacts with it, so the walk interacts once when it first hears a group. The select role in `speech.mjs` matches NVDA's "combo box" and VoiceOver's "pop up button"; both readers' phrasing comes from hosted runs.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the border and focus ring of every field and that the focused month still paints the month chosen with type-ahead.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The template always renders the legend "Date of Birth", so the fields ask for the user's own data and 1.3.5 is `component`. The memorable date has no error state, validation or submission, so 3.3.1, 3.3.3 and 3.3.4 are `not-triggered`. The sticky header is a consumer example, so 2.4.11 is `consumer-example`. Pressing the month opens the browser's own list, so 2.5.2 is partly tested. A passing test establishes only its named scenario, never a whole criterion.
