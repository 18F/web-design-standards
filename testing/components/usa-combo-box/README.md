# usa-combo-box accessibility tests

Vitest and Playwright tests against the real `usa-combo-box` Twig template, the upstream four-instance test pattern and compiled USWDS assets, in the shipped `default`, `disabled`, `aria-disabled` and `multiple` stories, their configurations and consumer examples. They check names, roles and states, keyboard and pointer choice and clearing, the result-count status, focus rings, contrast and forced colors, reflow at 320px, with text spacing and at browser zoom up to 400%, emulated phone taps, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "combo-box/*"
```

This builds unchanged USWDS source, then runs every `combo-box/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "combo-box/chromium" -t CX-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-A01` axe reports no violations idle, with the list open and with a value chosen, in the disabled and multiple stories and with the consumer validation error shown. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-C01` the shipped label, placeholder and button names identify the fruit and the actions. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-E01` the required state and hint survive enhancement. `CX-E02` and `CX-E03` the consumer validation example identifies an empty submission and clears the error after a keyboard choice. `CX-E04` the purchase review lets the user change the choice before confirmation. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-K01` Tab and Shift+Tab leave collapsed and open lists without a new value, across four combo boxes too. `CX-K02` Enter and Space commit a filtered option. `CX-K03` keyboard clear. `CX-K04` Escape, Tab and Shift+Tab abandon a query. `CX-K05` disabled inputs are skipped. `CX-K06` `aria-disabled` inputs change nothing and hide the clear button. `CX-K08` text editing keys. `CX-K09` to `CX-K11` custom filter, no-filtering and accented options by keyboard. |
| `keyboard-context.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-K07` focus, typing, choosing and clearing on the consumer purchase form cause no submission, navigation or new window, with window and submission controls. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-L01` result counts update the existing status region without moving focus, for every query, accented queries and each of four combo boxes, with status region controls. |
| `markup.unit.test.mjs` | `unit` | `CX-M01-template` and `CX-M01` the Twig markup, each rendered response and each composed consumer page have valid structure and unique IDs, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `CX-N00` the screen reader delivers trusted keys and Tab to plain controls. `CX-N01` to `CX-N05` label, role, collapsed state, preset value, options, committed value and the unavailable state are spoken. `CX-N06` to `CX-N09` the correction, required state, clear button and hint are spoken. `CX-N10` filtered choices are spoken with their position. |
| `speech.unit.test.mjs` | `unit` | `CX-N01` to `CX-N05` and `CX-N08` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-O01` labels and options keep their text and order without CSS. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-P01` the input, toggle, clear button and options are at least 24px. `CX-P02` the toggle, options and clear button act only when the mouse is released on them. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-R01` long content fits at 320px and a scrolled option can be chosen, with clipping and wrapping controls. `CX-R02` and `CX-R02-error` text spacing keeps the label, hint, options and error readable while choosing, clearing and correcting. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-S01` names and roles. `CX-S02` expanded state and listbox references. `CX-S03` input, select and selected option agree on the value. `CX-S04` disabled exposure. `CX-S05` four combo boxes keep unique references, Tab order and independent values. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `CX-T01` rotation keeps the chosen value. `CX-T02` single-finger taps open the list, choose an option and clear it. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `CX-T03` the toggle, an option and the clear button act only on release, and a move outside or a cancelled touch activates nothing. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `CX-V01` and `CX-V01-disabled` painted focus rings, with focus paint controls. `CX-V02` text and placeholder contrast. `CX-V03` boundary and icon contrast, with icon paint and boundary controls. `CX-V04` the selected option differs in lightness. `CX-V05` and `CX-V05-icons` forced colors keep icons and focus painted. `CX-V06` focus stays below the sticky header, with an overlay control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `CX-W01` installed light and dark palettes keep the input border, icons and input, option and clear button focus painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `CX-Z01` and `CX-Z02` long content fits and keyboard choice and clearing work at 125% to 200% and at 400% browser zoom. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openComboBox` fixture. |
| `fixture.mjs` | The combo box page server, its variants, configurations and integrations, and the CLI entry. |
| `assertions.mjs` | Locators, keyboard entry and choice, and the content fit check, which runs `expectPopupContentFits` from `#support/layout.mjs` with the combo box list and its options. |
| `paint.mjs` | The toggle and clear icon paint check, which runs `expectIconButtonPaint` from `#support/color.mjs` with each button's shape. |
| `speech.mjs` | The combo box announcement check, which runs `expectComboboxSpeech` from `#support/native/speech.mjs` with the shipped label, and the spoken-text parsers for the option, value and clear button announcements. |
| `zoom.mjs` | The zoom driver: `openZoomedComboBox`, `expectActualZoom` and `expectZoomUnchanged`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `disabled` and `aria-disabled`, plus `multiple`, the upstream test pattern with four combo boxes on one page.
- Configurations: `preset`, `placeholder`, `disabled-preset`, `aria-disabled-preset` and `required` set Twig parameters. `custom-filter`, `no-filtering` and `diacritics` change the select before enhancement.
- Integrations: `hint` attaches a hint to the `<select>` before enhancement and does not copy it to the generated input, so a lost relationship fails. `validation` adds a required consumer form with its own error message and recovery. `transaction` wraps the combo box in a purchase form with a review step.
- Query parameters: `long=1` swaps in a long label and option for reflow and zoom. `layout=sticky` places the default rendering below a sticky page header.
- Sentinels: the "Before combo boxes" and "After combo boxes" buttons sit before and after the example.

## Notes

### Keyboard model

The shipped widget moves DOM focus into options on ArrowDown, unlike the APG combo box example, which keeps focus on the input and uses `aria-activedescendant`. The tests check the shipped model and do not score the APG difference.

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `CX-ARIA-DISABLED` | USWDS defect | every environment | `CX-K06`, `CX-N05` |
| `CX-ARIA-DISABLED-CLEAR-SHOWN` | USWDS defect | every environment | `CX-K06` |
| `CX-CLEAR-FOCUS-FORCED-COLORS` | USWDS defect | every environment | `CX-V05`, `CX-W01` |
| `CX-HIGHLIGHT-REFERENCE-STALE` | USWDS defect | every environment | `CX-K10` |
| `CX-HINT-RELATION-MISSING` | USWDS defect | every environment | `CX-E01`, `CX-N07`, `CX-N09` |
| `CX-PLACEHOLDER-CONTRAST` | USWDS defect | `firefox`, `webkit` | `CX-V02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `CX-V01-disabled`, `CX-V05`, `CX-V05-icons` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project combo-box/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each capture holds the speech of one key, and DOM focus and value are checked separately, so speech never borrows a value from an earlier key. A screen reader may consume Enter on the clear button and run the native button action, so `CX-N08` observes the trusted click instead of a keydown.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the input border, both icons and keyboard focus on the input, an option and the clear button.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The sticky header, validation and purchase pages are consumer examples, so 2.4.11, 3.3.1, 3.3.3 and 3.3.4 are `consumer-example`. A passing test establishes only its named scenario, never a whole criterion.
