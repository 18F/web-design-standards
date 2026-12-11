# usa-range-slider accessibility tests

Vitest and Playwright tests against the real `usa-range` Twig template and compiled USWDS assets, in the shipped `default`, `disabled` and `aria-disabled` stories, the documented unit and preposition options and consumer examples. They check the slider's name, value and value text and their updates, arrow, Page Up, Page Down, Home and End keys, a track click or tap that sets a value without dragging, pointer and touch cancellation, target size, track, thumb and focus ring contrast, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech, forced colors and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "range-slider/*"
```

This builds unchanged USWDS source, then runs every `range-slider/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "range-slider/chromium" -t RS-P03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-A01` axe reports no violations in each story and option, with a control for an unnamed slider. `RS-A02` none after a keyboard value change, in the sticky header and card examples, and during and after review. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-E01` the consumer review form shows the pledge set with the slider, lets it be changed, and records it only on confirmation, with a control for a form that records before review. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-K01` Tab and Shift+Tab order with no trap. `RS-K02` to `RS-K04` arrow, Page Up, Page Down, Home and End keys set the value by the step and fire one change each. `RS-K05` and `RS-K06` the disabled slider is skipped and the `aria-disabled` one stays reachable. `RS-K07` and `RS-K08` no context change on focus or on a value change, with transient window controls. |
| `markup.unit.test.mjs` | `unit` | `RS-M01-template` and `RS-M01` the Twig markup and each rendered response, and `RS-M01-consumer` the composed consumer pages, have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-M01-consumer` the page stays valid after USWDS adds the painted value and during review, with a duplicated ID control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `RS-N00` prerequisite: ArrowRight reaches a plain HTML slider as a trusted key. `RS-N01` Tab announces the label, the slider role and the value text. `RS-N02` ArrowRight announces the new value text while focus stays. `RS-N03` the value text carries its unit. `RS-N04` the `aria-disabled` slider is announced unavailable. |
| `speech.unit.test.mjs` | `unit` | `RS-N01` to `RS-N03` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-O01` label, hint, slider and painted value are read in the order they are painted, with a control for a painted value shown before its slider. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-P01` the slider holds an uncovered 24 by 24 square, with a short slider control. `RS-P02` dragging the thumb away and back, or pressing the track and sliding back to the starting value, before release commits nothing, with a control for a slider that commits while dragging. `RS-P03` one click on the track sets the value. `RS-P04` and `RS-P05` clicks on the disabled and `aria-disabled` sliders change nothing. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-R01` text and the slider fit at 320px at the initial and the largest value, with controls for a clipped hint, a painted value drawn over the slider and a fixed-width slider. `RS-R02` text spacing keeps text and the slider fully visible, with a clipping control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-S01` the visible label names the slider and the hint describes it. `RS-S02`, `RS-S02-unit` and `RS-S02-preposition` the slider role, value and value text. `RS-S03` each arrow key updates the value text and the painted value. `RS-S04` the painted value is hidden so the value is read once, with a control. `RS-S05` disabled state. `RS-S06` keys leave an `aria-disabled` slider unchanged. |
| `semantics.chromium.test.mjs` | `chromium` | `RS-S07` Chromium's accessibility tree holds the slider role, its range, the link to the hint and the value, and the new value after ArrowRight, with a control for a hidden slider. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `RS-T02` a tap on the track sets the value, and the slider fits a phone in portrait and landscape, with a clipped hint control. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `RS-T01` a touch that slides the thumb away and back, or lands on the track and slides back to the starting value, before release commits nothing, with a control for a slider that commits while sliding. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `RS-V01` and `RS-V02` a painted focus ring and its contrast. `RS-V03` text contrast. `RS-V04` track and thumb edge contrast. `RS-V05` disabled lightness. `RS-V06` track, thumb and focus ring under emulated forced colors. `RS-V07` the `aria-disabled` focus ring. `RS-V08` the focused slider stays below the sticky header. Each has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `RS-W01` installed light and dark palettes keep the track, thumb and focus ring visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `RS-Z01` and `RS-Z02` text and the slider fit and keys set the value from 125% to 200% and at 400% browser zoom, with fit controls. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openRangeSlider` fixture. |
| `fixture.mjs` | The range slider page server, its variants, configurations and integrations, the native prerequisite page, and the CLI entry. |
| `slider.mjs` | The slider's ID, initial value, step and maximum, the value, value text and painted value reader, the change recorder and the Tab helper. |
| `paint.mjs` | Pixel measurements of the track and thumb, the points a pointer or finger uses, and the track, thumb and focus ring checks. |
| `fit.mjs` | The text and slider fit check, which holds the painted value to being visible and unobscured rather than to its own box. |
| `speech.mjs` | The spoken-text parsers for the slider role and the value text. |
| `zoom.mjs` | The zoom driver: `openZoomedRangeSlider` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `disabled` and `aria-disabled`.
- Configurations: `unit` (`data-text-unit="percent"`) and `preposition` (`data-text-preposition="de"`), the documented value text options.
- Integrations: `review` wraps the shipped slider in a consumer pledge form with a review step that records confirmed values instead of sending them.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Native prerequisite: `/native-prerequisite` serves a plain HTML range input without USWDS assets.
- Sentinels: the "Before range sliders" and "After range sliders" buttons sit before and after the example.

## Notes

### Value text

Chromium's accessibility tree reports the numeric value as value text, never `aria-valuetext`, so no CI lane proves the value text string reaches the tree. It is checked in the page and spoken by screen readers in the NVDA and VoiceOver lanes.

### Lanes without tests

- Status (`L`): the slider sends no status messages. The painted value is `aria-hidden` and screen readers read the value from the slider itself, so 4.1.3 is `not-triggered`.
- Copy (`C`): the story's label and hint are placeholder text that each site replaces, so no reviewed wording guards them and 2.4.6 leaves the wording to each site (`shared`).

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior.

### Behavior not registered as a known issue

Observed in `packages/usa-range/src/index.js` and its styles:

- The painted value and the value text update only on `change`. While a mouse or finger drags the thumb they keep the old value until release, so the painted number lags the thumb.
- The shipped input has no `name`, so a form that contains it submits no value. The review example reads the slider's value directly.
- `.usa-range__value` is 5% of the row wide, 14.4px at a 320px viewport and 16px at 1280px, narrower than its text. At 320px the value 100 spans 289.6px to 314.9px, past its box and the form group's 304px edge into the page gutter. It stays inside the viewport, clear of the slider and its focus ring, so the fit check holds it to being visible and unobscured instead.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `RS-ARIA-DISABLED` | USWDS defect | every environment | `RS-S06`, `RS-P05` |
| `RS-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `RS-V05` |
| `RS-WEBKIT-TOUCH-CHANGE` | Platform limitation | `webkit-touch` | `RS-T02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `RS-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project range-slider/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Screen readers let a slider take arrow keys only after passing them through, so `RS-N00` and `RS-N02` call `reader.passNextKey` before ArrowRight and prove one trusted keydown reached the slider. The label and hint both contain the word "slider", so the role parser removes them before it looks for the role.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the track and thumb edges and the keyboard focus ring.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The slider holds no wrong value and sends no status messages, so 3.3.1, 3.3.3 and 4.1.3 are `not-triggered`. Rotation and a single-finger tap are checked on emulated phones, so 1.3.4 and 2.5.1 are `device-emulation`. The sticky header and the review form are consumer examples, so 2.4.11 and 3.3.4 are `consumer-example`. A passing test establishes only its named scenario, never a whole criterion.
