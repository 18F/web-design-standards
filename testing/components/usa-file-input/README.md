# usa-file-input accessibility tests

Vitest and Playwright tests against the real `usa-file-input` Twig template and compiled USWDS assets, in the shipped `default`, `error`, `multiple`, `specific`, `wildcard`, `disabled`, `aria-disabled` and test pattern stories and in consumer examples. They check choosing files from the keyboard, the mouse and touch without dragging, the status announcement and preview names, the error for a rejected type, disabled and `aria-disabled` behavior, focus on the native input, focus rings and contrast, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "file-input/*"
```

This builds unchanged USWDS source, then runs every `file-input/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "file-input/chromium" -t FI-L01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-A01` axe reports no violations before and after a selection, after a rejection, in every story, in the sticky header and card examples and during review. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-C01` the instructions keep the nonsensory "choose from folder" action. `FI-C02` labels, hints and the preview heading say what to upload, which types are accepted and how many files are selected. Both are `reviewed-copy`. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-E01` a dropped file of the wrong type is removed and a visible error names the problem. `FI-E02` choosing an accepted file clears it. `FI-E03` the error story shows its message above the input. `FI-E04` the consumer review form lets files be reviewed and changed before submitting, with a control for a form that submits on choosing. `FI-E05` the accepted types stay visible next to the error, with a control for a hint hidden on rejection. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `FI-W01` installed light and dark palettes keep the focus ring and the rejection's bold error text visible. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-K01` Tab and Shift+Tab order through one and two inputs. `FI-K02` Space and Enter open the file chooser and the chosen files become the selection. `FI-K03` no trap after a selection or a rejection. `FI-K04` and `FI-K05` the disabled input is skipped and the `aria-disabled` input stays reachable. `FI-K06` and `FI-K07` no context change on focus or when files are chosen. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-M01-consumer` the page stays valid after USWDS adds previews and the type error and during review, with a duplicated status ID control. |
| `markup.unit.test.mjs` | `unit` | `FI-M01-template`, `FI-M01` and `FI-M01-consumer` the Twig markup, each rendered response and the composed consumer pages have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-P01` each input holds an uncovered 24 by 24 square, with a control for a short input. `FI-P02` a mouse press that moves off the input opens nothing, with a control for a chooser opened on press. `FI-P03` one click opens the file chooser and selects files without dragging. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-O01` label, hint, error message and input are read in the order they are painted, with a control for a hint painted below its input. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-R01` text, the type error, the drop target and the input fit at 320px before and after a selection and after a rejection, with controls for clipped instructions, a hint past the right edge and a type error over the instructions. `FI-R02` text spacing keeps them fully visible, with a clipping control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `FI-Z01` and `FI-Z02` text fits and the keyboard chooses files from 125% to 200% and at 400% browser zoom, and the type error fits, with fit controls. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `FI-N01` Tab into the input announces a button role and its hint. `FI-N02` it announces the visible label. `FI-N03` Tab into the `aria-disabled` input announces it as unavailable. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-S01` button role and hint description. `FI-S02` the name includes the visible label. `FI-S03` previews are hidden and a polite status reads the files once, with a control for previews left exposed. `FI-S04` and `FI-S05` disabled state, and the `aria-disabled` input accepts no files. `FI-S06` the error story's message is tied to the input. `FI-S07` a rejection puts the type error in the name or description, with a control. |
| `semantics.chromium.test.mjs` | `chromium` | `FI-S08` the accessibility tree exposes the status region as polite with the empty status and then the chosen files, with controls for status text hidden from the tree and a region without `aria-live`. |
| `speech.unit.test.mjs` | `unit` | `FI-N01` to `FI-N03` controls for the spoken-text parser the native test uses. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-L01` to `FI-L05` the polite status after choosing and choosing again, after a rejection and with two inputs on one page, on a paused clock. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `FI-T01` touch down opens nothing, release inside opens the file chooser once, and a touch press that slides off opens nothing. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `FI-T02` a tap opens the file chooser and the selection fits a phone in portrait and landscape, with a clipping control. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `FI-V01` to `FI-V03` painted focus rings, including after a selection or rejection and on the `aria-disabled` input. `FI-V04` and `FI-V05` text contrast. `FI-V06` ring contrast. `FI-V07` rejection cues beyond color. `FI-V08` disabled lightness. `FI-V09` and `FI-V10` the ring and the rejection cues under emulated forced colors. `FI-V11` the focused input stays below the sticky header. `FI-V12` each preview drops its loading spinner once its file is read. Each has a control except `FI-V02` and `FI-V10`. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openFileInput` fixture. |
| `files.mjs` | The field definitions, the files the tests choose and drop, the status delay and text, the input state reader, and the tab, choose, drop and select helpers. |
| `fit.mjs` | The text, type error, drop target and input fit check. |
| `fixture.mjs` | The file input page server, its variants and integration, and the CLI entry. |
| `known-issues.mjs` | The suite's known issues. |
| `paint.mjs` | The focus ring paint and contrast checks, rejecting a file in the specific input, and the rejection cue check. |
| `speech.mjs` | The spoken-text parser for the label, button role, hint and unavailable status. |
| `zoom.mjs` | The zoom driver: `openZoomedFileInput`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `error`, `multiple`, `specific`, `wildcard`, `disabled`, `aria-disabled` and `test`. `test` renders the shipped test pattern template, which places the default and specific inputs on one page. It is USWDS markup with nothing added, so it is a variant, not an integration; tests describe it as the test pattern.
- Integrations: `review` wraps the shipped multiple input in a consumer upload form with a review step that records submissions instead of navigating.
- Query parameters: `layout=sticky` places the default rendering below a sticky page header, and `layout=card` inside a scrollable card.
- Sentinels: the "Before file inputs" and "After file inputs" buttons sit before and after the example.

## Notes

### Trusted and untrusted input

Keyboard, pointer and touch tests open the file chooser with trusted input: a real key press, mouse click or CDP touch sequence. The files are then chosen in the browser's own chooser through Playwright's `FileChooser.setFiles`. Where a test is about what happens after files arrive, `chooseFiles` uses `setInputFiles`, which is untrusted: it assigns the files whatever `accept` says, as a native drop does, and fires `input` and `change`. `dropFiles` dispatches untrusted `dragenter`, `dragover` and `drop` events carrying a real `DataTransfer`, which drive the USWDS drag handlers; the browser does not assign files from a synthetic drop, so `setInputFiles` then stands in for that assignment.

### Dragging is optional

Every required path chooses files with one click, tap or key press (`FI-P03`, `FI-T02`, `FI-K02`), so dragging files onto the drop box is never needed.

### Touch wording

On a device with no hover and a coarse pointer, USWDS drops "Drag files here or" and the instructions and the input's name read "Choose from folder". The touch tests expect that wording.

### Paused clock

USWDS changes the status text 1000 ms after a selection. `status.test.mjs` pauses the Playwright clock before navigation and advances it past that delay; the other tests wait for the settled status on the real clock.

### Screen reader coverage of the status

The native screen reader jobs can press keys but cannot drive the operating system's file dialog, so no native test chooses a file. The status text, politeness and focus are checked in the browser by `FI-L01` to `FI-L05`, and `FI-S08` reads the status's politeness and text from Chromium's accessibility tree, which screen readers consume. 4.1.3 is marked partly tested.

### Behavior not registered as a known issue

Observed in `packages/usa-file-input/src/index.js` and its styles:

- The drag-over state is hover-like feedback. The `handleDragOver` listener adds `usa-file-input--drag` to the `.usa-file-input__target` itself, so the descendant rule `.usa-file-input--drag .usa-file-input__target` never matches and the dashed border keeps its color. Only `.usa-file-input--drag .usa-file-input__box` applies, changing the fill from white to primary-lighter (`#d9e8f6`), measured at 1.25:1. Dropping is an optional path: one click, tap or key press chooses files (`FI-P03`, `FI-T02`, `FI-K02`).
- The type error sits in the instructions' bottom padding with a negative margin, by design. Its 1.15 line height is shorter than the font's content height, so Firefox reports its text outside its own box, and it ignores the pointer, so `fit.mjs` checks it separately from the shared text fit check.
- The default type error says only that the type is not valid. The hint that names the accepted types stays visible above the drop target (`FI-E05`).

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `FI-ARIA-DISABLED` | USWDS defect | every environment | `FI-S05` |
| `FI-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `FI-V08` |
| `FI-ERROR-RELATION-MISSING` | USWDS defect | every environment | `FI-S06` |
| `FI-LABEL-RELATION-MISSING` | USWDS defect | every environment | `FI-S02`, `FI-N02` |
| `FI-REJECTION-BLOCKS-OTHER-INPUT` | USWDS defect | every environment | `FI-L05` |
| `FI-REJECTION-STATUS-MISSING` | USWDS defect | every environment | `FI-L03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `FI-V09`, `FI-V10` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project file-input/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Each test Tabs from the "Before file inputs" sentinel to the input with a native key and reads the speech captured for that Tab.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks the focus ring on the default input and, after a rejection, the bold error text and the ring on the specific input.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The status, previews, type error and spinner come from USWDS JS itself, so 1.1.1, 2.2.2, 3.3.1 and 4.1.3 are `component`. The sticky header and the review form are consumer examples, so 2.4.11 and 3.3.4 are `consumer-example`. The instructions identify the input and the error text a rejected file, so 1.4.11 claims the focus ring and not the drop box border. 4.1.3 leaves screen reader speech of the status untested, so that row is partly tested. A passing test establishes only its named scenario, never a whole criterion.
