# usa-character-count accessibility tests

Vitest and Playwright tests against the real `usa-character-count` Twig template and compiled USWDS assets, in the shipped `default`, `disabled` and `aria-disabled` stories and in consumer examples. They check the visible count and the screen reader status while typing, pasting and deleting, the invalid state over the limit, keyboard and pointer use, focus rings and contrast, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "character-count/*"
```

This builds unchanged USWDS source, then runs every `character-count/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "character-count/chromium" -t CC-L03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-A01` axe reports no violations under and over the limit, in the disabled and `aria-disabled` stories, in the sticky header and card examples and during review. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-E01` passing the limit marks the field invalid, adds the error styles and says how many characters to remove. `CC-E02` deleting the extra characters clears them. `CC-E03` the consumer review form blocks an over-limit message and sends only after review, with a control for a form that skips validation. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-K01` and `CC-K02` Tab and Shift+Tab order with no trap over the limit. `CC-K03` typing and Backspace. `CC-K04` and `CC-K05` disabled fields are skipped and `aria-disabled` fields stay reachable. `CC-K06` and `CC-K07` no context change on focus or when passing the limit. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-L01` to `CC-L07` the visible count and the screen reader status after typing, pasting, deleting and clearing, on a paused clock: the 1200 ms pause, its restart, the assertive exceeded message, the 100 ms recovery and characters typed past `maxlength`. |
| `markup.unit.test.mjs` | `unit` | `CC-M01` the Twig markup, each rendered response and the composed consumer page have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-M01` the page stays valid after USWDS adds the count status and during review, with a duplicated status ID control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `CC-N01` Tab into each field announces its label, an edit role and the limit. `CC-N02` and `CC-N03` the characters-left and limit-exceeded counts are spoken while focus stays in the field. |
| `speech.unit.test.mjs` | `unit` | `CC-N01` to `CC-N03` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-O01` label, hint, field and count are read in the order they are painted, with a control for a hint painted below its field. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-P01` both fields hold an uncovered 24 by 24 square. `CC-P02` a mouse press that moves off a field only moves focus. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-R01` text and fields fit at 320px under and over the limit, with controls for a clipped count and a hint past the right edge. `CC-R02` text spacing keeps text and fields fully visible, with a clipping control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-S01` label and description associations. `CC-S02` the painted count is hidden and a polite status reads it once. `CC-S03` textbox role and value. `CC-S04` and `CC-S05` disabled state, and `aria-disabled` fields reject typing. |
| `semantics.chromium.test.mjs` | `chromium` | `CC-S06` the invalid state and `CC-S07` the live region politeness Chromium exposes to screen readers under, over and back under the limit. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `CC-T02` a tap focuses the textarea and its over-limit count fits a phone in portrait and landscape. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `CC-T01` a touch press that slides off a field changes nothing. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `CC-V01` to `CC-V03` painted focus rings, including over the limit and on `aria-disabled` fields. `CC-V04` and `CC-V05` text contrast. `CC-V06` border and ring contrast. `CC-V07` over-limit cues beyond color. `CC-V08` disabled lightness. `CC-V09` and `CC-V10` the same under emulated forced colors. `CC-V11` focused fields stay below the sticky header. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `CC-W01` installed light and dark palettes keep field borders, focus rings and the over-limit cues visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `CC-Z01` and `CC-Z02` text and fields fit under and over the limit at 200% and 400% browser zoom, with fit controls. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openCharacterCount` fixture. |
| `fixture.mjs` | The character count page server, its variants and integrations, and the CLI entry. |
| `count.mjs` | The field definitions, the USWDS timer delays, `openPaused`, which opens a page on the paused clock, and the typing and count helpers. |
| `paint.mjs` | The focus ring and border contrast checks from each field's Tab stop, the text parts of a field and the over-limit cue check. |
| `fit.mjs` | The text and field fit check. |
| `speech.mjs` | The spoken-text parser for the count status. |
| `zoom.mjs` | The zoom driver: `openZoomedCharacterCount`, `expectActualZoom` and `expectZoomUnchanged`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `disabled` and `aria-disabled`.
- Integrations: `review` wraps the shipped textarea in a consumer message form with a review step that records submissions instead of navigating. The browser's own constraint validation still blocks a message over the limit.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Sentinels: the "Before character counts" and "After character counts" buttons sit before and after the example.

## Notes

### Paused clock

Tests that check timing pause the Playwright clock before navigation with `pauseClock` from `#support/isolation.mjs`, so the 1200 ms and 100 ms USWDS timers run only when a test advances the clock.

### Behavior not registered as a known issue

Observed in `packages/usa-character-count/src/index.js` and its styles:

- One screen reader debounce serves every field on the page. Typing in one field and then another within 1200 ms drops the first field's pending announcement.
- Over the limit the field is marked invalid at once, but clearing that state waits 100 ms. Submitting within 100 ms of a fix is still blocked, so `CC-E03` waits for the field to become valid.
- Initialization writes the full allowance to both statuses without counting a prefilled value, and adds no error styles or invalid state for a prefilled value over the limit. The shipped examples start empty, so no test covers this.
- From the desktop breakpoint `.usa-form-group--error` has a negative left margin, which moves the red error bar 20 px left of the form's edge. In a container flush with the viewport edge the bar is cut off.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `CC-ARIA-DISABLED` | USWDS defect | every environment | `CC-S05` |
| `CC-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `CC-V08` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `CC-V09`, `CC-V10` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project character-count/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

The status messages are spoken without a focus move, so each test reads the speech captured for the key that caused them. An ordinary key capture ends once speech has been quiet for about a second. The characters-left message after deleting back under the limit arrives 100 ms after the key and falls inside that capture, so `CC-N02` uses `reader.press`. The exceeded message arrives after a 1200 ms pause in typing, so `CC-N03` uses `reader.pressAndListen`, which sends the key through the operating system inside one capture held open for 2500 ms: the pause plus screen reader latency.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks both field borders and focus rings under and over the limit and the over-limit cues left once the palette replaces the red.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The count status comes from USWDS JS itself, so 3.3.1, 3.3.3 and 4.1.3 are `component`. The sticky header and the review form are consumer examples, so 2.4.11 and 3.3.4 are `consumer-example`. A passing test establishes only its named scenario, never a whole criterion.
