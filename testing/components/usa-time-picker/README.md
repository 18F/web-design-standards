# usa-time-picker accessibility tests

Vitest and Playwright tests against the real `usa-time-picker` Twig template and compiled USWDS assets, in the shipped `default`, `default-value`, `disabled` and `aria-disabled` stories, a configuration with time limits and consumer examples. They check the generated time list, the minimum, maximum and step limits, typed hour, minute and am or pm matching, the label and hint, names, roles and states, keyboard and pointer choice and clearing, the result-count status, focus rings, contrast and forced colors, reflow at 320px, with text spacing and at browser zoom up to 400%, emulated phone taps, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "time-picker/*"
```

This builds unchanged USWDS source, then runs every `time-picker/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "time-picker/chromium" -t TP-K03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-A01` axe reports no violations idle, with the list open and with a time chosen, in the preset, disabled, `aria-disabled` and limits examples and with the consumer validation error shown. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-C01` the shipped label, hint, preset time and button names identify the time and the actions. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-E01` the required state and the hint written into the template survive enhancement. `TP-E02` and `TP-E03` the consumer validation example identifies an empty submission and clears the error after a keyboard choice. `TP-E04` the booking review lets the user change the time before confirmation. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-K01` Tab and Shift+Tab leave collapsed and open lists without a new time. `TP-K02` Enter and Space commit the highlighted time. `TP-K03` typed hours, minutes and am or pm highlight the matching time, and a fully typed time commits from the input. `TP-K04` Escape, Tab and Shift+Tab abandon a query. `TP-K05` keyboard clear. `TP-K06` disabled inputs are skipped. `TP-K07` `aria-disabled` inputs change nothing and hide the clear button. `TP-K08` the limits bound the list and typed times outside them. `TP-K09` text editing keys. |
| `keyboard-context.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-K10` focus, typing, choosing and clearing on the consumer booking form cause no submission, navigation or new window, with window and submission controls. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-L01` result counts update the existing status region without moving focus, with and without limits, with status region controls. |
| `markup.unit.test.mjs` | `unit` | `TP-M01-template` and `TP-M01` the Twig markup, each rendered response and each composed consumer page have valid structure and unique IDs, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `TP-N00` the screen reader delivers trusted keys and Tab to plain controls. `TP-N01` to `TP-N05` label, role, collapsed state, preset time, times with their positions, the committed time and the unavailable state are spoken. `TP-N06` to `TP-N09` the correction, required state, clear button and hint are spoken. `TP-N10` a typed time within limits is spoken with its position. |
| `speech.unit.test.mjs` | `unit` | `TP-N01` to `TP-N04` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-O01` the label, hint and times keep their text and order without CSS. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-P01` the toggle, clear button and times are at least 24px, and the input keeps an uncovered 24px target beside the buttons. `TP-P02` the toggle, times and clear button act only when the mouse is released on them. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-R01` long content fits at 320px and a scrolled time can be chosen, with clipping and wrapping controls. `TP-R02` and `TP-R02-error` text spacing keeps the label, hint, times and error readable while choosing, clearing and correcting. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-S01` names and roles. `TP-S02` the list and the select offer every step between the limits, in order, with positions. `TP-S03` expanded state, listbox references and the highlighted time. `TP-S04` input, select and selected option agree on the time. `TP-S05` disabled exposure. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `TP-T01` rotation keeps the chosen time. `TP-T02` single-finger taps open the list, choose a time and clear it. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `TP-T03` the toggle, a time and the clear button act only on release, and a move outside or a cancelled touch activates nothing. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TP-V01` and `TP-V01-disabled` painted focus rings, with focus paint controls. `TP-V02` text contrast. `TP-V03` boundary, icon and error contrast, with icon paint and boundary controls. `TP-V04` the selected time differs in lightness. `TP-V05` and `TP-V05-icons` forced colors keep icons and focus painted. `TP-V06` focus stays below the sticky header, with an overlay control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `TP-W01` installed light and dark palettes keep the input border, icons and input, time and clear button focus painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TP-Z01` and `TP-Z02` long content fits and keyboard choice and clearing work at 125% to 200% and at 400% browser zoom, with and without limits. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTimePicker` fixture. |
| `fixture.mjs` | The time picker page server, its variants, configurations and integrations, and the CLI entry. |
| `assertions.mjs` | The label and hint text, the expected times between limits, keyboard entry, typed queries, the highlighted time, keyboard choice and the listed times check, built on the combo box suite's assertions. |
| `speech.mjs` | The spoken-text parsers for a time, the time picker, a time option and the committed time, built on the shared speech checks in `#support/native/speech.mjs`. |
| `zoom.mjs` | The zoom driver: `openZoomedTimePicker`, `expectActualZoom` and `expectZoomUnchanged`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `default-value` (1:00pm preset), `disabled` and `aria-disabled`.
- Configurations: `limits` sets the documented `data-min-time="09:00"`, `data-max-time="17:00"` and `data-step="15"` before enhancement.
- Integrations: `validation` adds a required consumer form with its own error message and recovery. `booking` wraps the time picker in a booking form with a review step.
- Hint: every example keeps the hint the template writes and ties to its input with `aria-describedby`. Nothing copies it to the generated combo box input, so a lost relationship fails.
- Query parameters: `long=1` swaps in a long label and hint for reflow and zoom. `layout=sticky` places the default rendering below a sticky page header.
- Sentinels: the "Before time pickers" and "After time pickers" buttons sit before and after the example.

## Notes

### Combo box reuse

The time picker enhances its input into a combo box with `data-disable-filtering`, so every time stays listed and a typed query only highlights the first match. The tests reuse the combo box suite's locators, keyboard, status, paint and speech helpers, and a defect in combo box code carries that suite's known issue.

### Keyboard model

Typing highlights the first matching time through `aria-activedescendant` while focus stays in the input. ArrowDown then moves DOM focus into the list, and Enter from the input commits only a fully typed time such as `2:30pm`. After a mouse click, tests move the pointer off the page before keyboard choice, because hover highlights the time under a stationary pointer when the list opens.

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior.

### Behavior not registered as a known issue

Observed in `packages/usa-time-picker/src/styles/_usa-time-picker.scss` and `packages/usa-combo-box/src/styles/_usa-combo-box.scss`:

- `.usa-time-picker` is `width: 10em`, while `.usa-combo-box--pristine .usa-combo-box__input` reserves `padding-right: calc(5em + 4px)` for the clear button and toggle. Once a time is chosen, the clear button starts 75.8px into the 160px input and covers its 80px center, so a click on the middle of the field clears the time. The input still holds an uncovered 24px target left of the buttons, which `TP-P01` checks.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `TP-HINT-RELATION-MISSING` | USWDS defect | every environment | `TP-E01`, `TP-N07`, `TP-N09` |
| `CX-ARIA-DISABLED` | USWDS defect | every environment | `TP-K07`, `TP-N05` |
| `CX-CLEAR-FOCUS-FORCED-COLORS` | USWDS defect | every environment | `TP-V05`, `TP-W01` |
| `CX-HIGHLIGHT-REFERENCE-STALE` | USWDS defect | every environment | `TP-K08` |
| `CX-HINT-RELATION-MISSING` | USWDS defect | every environment | `TP-E01`, `TP-N07`, `TP-N09` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `TP-V01-disabled`, `TP-V05`, `TP-V05-icons` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project time-picker/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each capture holds the speech of one key, and DOM focus and value are checked separately, so speech never borrows a value from an earlier key. The one exception is the highlighted time: Chromium's exposed focus follows `aria-activedescendant`, so NVDA speaks the time with its position when the typed character highlights it and says nothing when ArrowDown moves focus to that same option, while VoiceOver speaks it on the ArrowDown. `TP-N03`, `TP-N04` and `TP-N10` take the time from the ArrowDown capture, or from the last typed character's capture when the ArrowDown is silent, after checking in the page that the typed query made that option the active descendant and that ArrowDown focused the same option. Readers may say a time as `1:00pm`, `1:00 PM` or `1 colon 00 p.m.`, so time checks match all of those and reject another hour or the other half of the day.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the input border, both icons and keyboard focus on the input, a time and the clear button.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The sticky header, validation and booking pages are consumer examples, so 2.4.11, 3.3.1, 3.3.3 and 3.3.4 are `consumer-example`. USWDS ships no time validation, so the error checks cover only the consumer's required-field message. A passing test establishes only its named scenario, never a whole criterion.
