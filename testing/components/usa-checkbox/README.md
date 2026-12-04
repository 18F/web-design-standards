# usa-checkbox accessibility tests

Vitest and Playwright tests against the real `usa-checkbox` Twig templates and compiled USWDS assets, in the shipped default, tile, disabled, `aria-disabled`, indeterminate and test pattern stories and in consumer examples. They check names, legends, states and markup, keyboard, pointer and touch operation, required-choice errors and a live selection status, focus rings, contrast and color-independent shapes in the default and inverse themes, reflow at 320px, with text spacing and at browser and text-only zoom, motion, forced colors, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "checkbox/*"
```

This builds unchanged USWDS source, then runs every `checkbox/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "checkbox/chromium" -t CB-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-A01` axe reports no violations in every shipped story. `CB-A02` axe again after every enabled checkbox is checked by keyboard, in the sticky header and card examples, with the hint, while the required error is shown, during purchase review and after the status updates. `CB-A03` default and tile groups on one page, and a group rendered twice. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-C01` every group keeps its nonsensory selection instruction. `CB-C02` the example keeps its instruction and historical-figure names. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-E01` required instructions and hint. `CB-E02` submitting without the required choice identifies the error and its fix. `CB-E03` checking the box with Space clears the error. `CB-E04` purchase review and correction come before confirmation. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-K01` Tab and Shift+Tab order. `CB-K02` and `CB-K03` Space checks on key release and unchecks. `CB-K04` focus and selection keep focus, sibling values and the page. `CB-K05` Space leaves an `aria-disabled` checkbox unchanged. `CB-K06` focus and selection open no window, with controls for transient and `noopener` windows. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-L01` a selection updates the consumer live status without moving focus. |
| `markup.unit.test.mjs` | `unit` | `CB-M01-template` the raw Twig output, `CB-M01` each rendered response and `CB-M01-consumer` the composed consumer pages have valid structure and unique IDs, with a control per validator rule. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-M01-consumer` the page stays valid while the error is shown and during purchase review. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `CB-N01` to `CB-N06` Tab and Space announce name, role and checked, unchecked, mixed and unavailable states. `CB-N07` the legend is read before the options. `CB-N08` browse navigation reads a disabled checkbox. `CB-N09` to `CB-N11` the consumer hint, error, recovery and required instructions. `CB-N12` Space on a mixed checkbox announces checked. `CB-N13` the status is announced without moving focus. |
| `speech.unit.test.mjs` | `unit` | `CB-N01`, `CB-N03` to `CB-N05`, `CB-N07` and `CB-N08` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-O01` every legend precedes its labels and descriptions without author CSS. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-P01` label targets are at least 24px or spaced apart. `CB-P02` a label click toggles only its checkbox. `CB-P03` natively disabled and `CB-P05` `aria-disabled` checkboxes ignore label clicks. `CB-P04` moving off the label before release cancels activation. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-R01` labels fit and work at 320px, with tile description controls. `CB-R02` text spacing keeps labels, descriptions and keyboard operation. `CB-R03` a long label wraps without clipping. `CB-R04` the multi-column grid fits at 1280px and 320px. `CB-R05` and `CB-R06` the legend, hint and error fit at 320px and with text spacing. `CB-R07` right-to-left labels fit and indicators stay clear of label text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-S01` to `CB-S04` names, legends, unique IDs and initial states in every shipped story. `CB-S05` and `CB-S06` the mixed state and its clearing. `CB-S07` the tile name includes its description. `CB-S08` two groups on one page keep their IDs and references apart. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `CB-T03` rotation keeps selection and readable, usable controls. `CB-T04` a single-finger tap toggles only its checkbox. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `CB-T01` a touch press changes nothing until release. `CB-T02` sliding off the label cancels activation. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-V01` and `CB-V06` painted focus rings on checked, unchecked, mixed and `aria-disabled` controls. `CB-V02` text contrast. `CB-V03` boundary and fill contrast. `CB-V05` checked and mixed symbol contrast. `CB-V08` hint and error contrast. `CB-V09` disabled lightness. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-V10` focused checkboxes stay below the sticky header. `CB-V11` complete focus rings on each grid checkbox at 1280px and 320px. `CB-V18` right-to-left focus stays in view without horizontal scrolling. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-V04` emulated forced colors keep a contrasting boundary and the checked image. `CB-V07` they keep a painted focus ring on checked and unchecked controls. |
| `visual-motion.test.mjs` | `chromium`, `firefox`, `webkit` | `CB-V19` no state declares an animation or transition. `CB-V19-paint` the example paints identically for one second after a change. |
| `visual-themes.test.mjs` | `chromium`, `firefox`, `webkit` | In the default and inverse themes: `CB-V12` states keep different shapes without color. `CB-V13` text contrast in every state. `CB-V14` four-sided focus in the scrollable card. `CB-V15` boundary and symbol contrast. `CB-V16` forced colors keep the symbols. `CB-V17` focus ring contrast. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `CB-W01` installed light and dark palettes keep focus and the checked and mixed symbols visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `CB-Z01` labels fit and keyboard selection works from 125% to 200% browser zoom, and the legend, hint and error fit at 200%. `CB-Z02` the same at 400%, with a fit control. |
| `text-zoom.firefox.test.mjs` | `firefox` | `CB-Z03` Firefox text-only zoom at 200% doubles text in the same viewport, and labels, legend, hint and error still fit. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openCheckbox` fixture. |
| `fixture.mjs` | The checkbox page server, its variants and integrations, raw Twig markup for the unit tests and the CLI entry. |
| `example.mjs` | The shipped example's instruction, names, description and IDs, and the consumer error and purchase review helpers. |
| `paint.mjs` | Pixel crops of boundaries, indicators and focus rings, and the boundary, symbol, shape and focus ring checks. |
| `fit.mjs` | The label, text block and grid fit checks, the grid column count and the indicator overlap check, which runs `expectBeforeBoxClearOfText` from `#support/layout.mjs` on the example's labels. |
| `speech.mjs` | The spoken-text parsers for checkbox state and browse speech. |
| `zoom.mjs` | The zoom driver: `openZoomedCheckbox` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |
| `themes.scss` | The inverse theme: the `checkbox-colors("green-80", "green-warm-10v")` mixin example. |

## Fixtures

`fixture.mjs` renders the upstream Twig files, chosen with the `variant` query parameter (default `default`), and serves freshly compiled USWDS assets from localhost. Fixtures never repair product behavior.

- Variants: `default`, `tile`, `disabled`, `disabled-tile`, `aria-disabled`, `aria-disabled-tile`, `indeterminate`, `indeterminate-tile`, `test` and `multi-column` (the multi-column test pattern).
- Integrations: consumer-owned behavior on top of the unchanged template. `hint` adds a `usa-hint` description. `validation` adds a required choice with a scripted error and recovery. `transaction` is a purchase form with a review step. `status` announces each change through a `role="status"` message fetched from `/selection-status`. `pair` puts the default and tile groups on one page. `repeated` renders the default group twice with the second copy's IDs suffixed, as a consumer must, because the template hardcodes its IDs.
- Query parameters: `theme=inverse` loads `themes.scss`. `layout=sticky` places the example below a sticky page header, and `layout=card` inside a scrollable card.
- Sentinels: the "Before checkboxes" and "After checkboxes" buttons (`#before-checkbox`, `#after-checkbox`) sit before and after `#checkbox-example`.

## Notes

### Theme matrix

Visual checks read screenshot pixels during the test; there are no saved baselines. The theme matrix is the compiled default and the inverse theme, each with the default and tile variants, plus the scrollable card at 320px and 1280px. Arbitrary consumer Sass settings and layouts are outside it.

### Project checks

Complete four-sided focus rings and boundaries are a stricter project check, not a claim that WCAG requires that shape. `CB-K06` counts requests for new windows on focus and change by delegating to the browser's own `window.open`, so transient and `noopener` windows count too. Counting blocked requests is also a project expectation, not a WCAG failure on its own. The tile description is a `span`, not a paragraph, so paragraph spacing belongs to consuming content.

### Example scope

The copy checks protect the documented historical-figure example, not arbitrary application wording. The consumer tests cover those example integrations, not arbitrary purchasing or validation code.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `CB-ARIA-DISABLED` | USWDS defect | every environment | `CB-K05`, `CB-P05` |
| `CB-GLYPH-FORCED-COLORS` | USWDS defect | `firefox` | `CB-V04`, `CB-V16` |
| `CB-GRID-FOCUS-OBSCURED` | USWDS defect | every environment | `CB-V11` |
| `CB-INVERSE-ERROR-CONTRAST` | USWDS defect | every environment | `CB-V08` |
| `CB-INVERSE-GLYPH` | USWDS defect | every environment | `CB-V12` |
| `CB-INVERSE-HINT-CONTRAST` | USWDS defect | every environment | `CB-V08` |
| `CB-MIXED-STATE-MISSING` | USWDS defect | every environment | `CB-N05`, `CB-N12`, `CB-S05`, `CB-S06` |
| `CB-RTL-OFFSCREEN-INPUT` | USWDS defect | every environment | `CB-R07`, `CB-V18` |
| `CB-TILE-FOCUS-CONTRAST` | USWDS defect | every environment | `CB-V17` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `CB-V04`, `CB-V07`, `CB-V16` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project checkbox/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each test asserts the command's speech and the DOM state together. Missing or contradictory speech fails even when the DOM changed correctly, and speech naming another checkbox cannot establish the target's state. An associated hint must be spoken with the label when the checkbox receives focus. After a native command times out, the worker refuses to start another reader; those failures point to the environment or driver, not the component.

`CB-N11` and `CB-N13` use exactly two native Tabs. On a mismatch their diagnostics pair each command with DOM focus and include bounded Safari front-window and application information, plus the full keyboard access and Safari tab-to-links preferences. Failure to reach the checkbox is a routing problem, not a required-state or status-message defect; do not add fallback keys or focus the product to hide it.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners. Each test applies the installed `hcwhite.theme` or `hcblack.theme` palette through Windows APIs, requires forced colors and exact agreement between the OS palette and the browser's `Canvas` and `CanvasText`, then checks focus and glyph pixels without browser forced-color emulation, and restores the saved desktop settings. Applying a palette has a 60 second deadline for cold theme switching, inside a longer per-test budget that leaves time to restore. A setup timeout is an environment problem, not a component bug.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The hint, required error, purchase review, live status and sticky header are consumer examples, so 2.4.11, 3.3.1, 3.3.3, 3.3.4 and 4.1.3 are `consumer-example`. Orientation and pointer gestures use touch emulation, so 1.3.4 and 2.5.1 are `device-emulation`. 4.1.1 is `standard-interpretation`: the W3C's errata record it as satisfied for HTML, so no test counts toward it; `HTML-VALID` is the project's own row for the `html-validate` checks of the raw template output, before a DOM parser can repair it. A passing test establishes only its named scenario, never a whole criterion. Sources: [W3C checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/), [USWDS checkbox checklist](https://designsystem.digital.gov/components/checkbox/accessibility-tests/).
