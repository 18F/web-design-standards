# usa-step-indicator accessibility tests

Vitest and Playwright tests against the real `usa-step-indicator` Twig template and compiled USWDS assets, in the nine shipped stories and in a consumer multi-step form example. They check the rendered markup, the ordered list of steps with each step's hidden completed or not completed text and its list role in screen readers, the single current step, the level-4 heading and its wording, the order in which the segments and heading are shown, text, bar and counter contrast, telling the current and completed steps apart without color, in forced colors and in Windows high contrast, reflow at 320px, text spacing and browser zoom up to 400%, the status message a consumer form writes when it moves to the next step, and NVDA and VoiceOver speech on hosted runners. Desktop checks run at 1280px, and most run again at 320px, where the step labels and counters are hidden. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "step-indicator/*"
```

This builds unchanged USWDS source, then runs every `step-indicator/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "step-indicator/chromium" -t SI-S02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-A01` axe reports no violations in every story at 1280px and 320px and in the multi-step form example before and after Continue, with a control for a segment list with a non-item child. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-C01` the step labels, hidden status words and heading counter carry the shipped wording in the default and short stories, and the default story's whole heading reads Step 3 of 5 Supporting documents. The short story's heading label is left to `SI-S04`. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SI-W01` installed light and dark palettes keep every segment bar of the default story visible at 1280px and 320px. `SI-W02` they keep every counter circle of the counters story visible. `SI-W03` they keep a completed step of the default story painted apart from one not completed at 1280px and 320px. |
| `markup.unit.test.mjs` | `unit` | `SI-M01-template` the raw Twig markup of every story, before a DOM parser can repair it, `SI-M01` each rendered response and `SI-M01-consumer` the multi-step form page have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-O01` the segments are shown left to right on one row in reading order at 1280px and 320px, with controls for a segment list reversed by CSS and one stacked in a column. `SI-O02` the heading is shown below the segments with its step numbers before its label, with a control for a heading moved above the segments. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-R01` the segments and heading fit at 320px in every story and with a long heading label, with controls for a segment list too wide for 320px and a heading label that does not wrap. `SI-R02` text spacing keeps the heading, and where they show the step labels and counters, readable at 1280px and 320px, with controls for a step label held to one line and one wider than its segment. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SI-Z01` the segments and heading, and where they show the step labels and counters, fit from 125% to 200% browser zoom in every story, with controls for a step label held to one line, a counter wider than its segment and a counter number taller than its circle. `SI-Z02` the segments and heading fit at 400% browser zoom, with a control for a segment list too wide for the viewport. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SI-N00` prerequisites: a plain ordered list with its item count, a plain list item with `aria-current` and a plain level-4 heading on a bare page. `SI-N01` the screen reader cursor reads each step label with its completed or not completed text. `SI-N02` it announces Supporting documents as current and no other step. `SI-N03` it reads the heading as level 4 with Step 3 of 5 Supporting documents. `SI-N04` Enter on Continue in the multi-step form example announces Step 4 of 5: Signature while focus stays on Continue. `SI-N05` the screen reader cursor announces the default story's steps as a list of 5 items. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-S01` the segments of each labeled story form an ordered list, an `ol` element, whose items read each label and its hidden status. `SI-S02` only the current step carries `aria-current` at 1280px and 320px. `SI-S03` the no-labels lists are hidden from screen readers or mark the current step. `SI-S04` the level-4 heading reads Step, the current position, of the step count and the current step's label. Each has a control, `SI-S01` also one for an unordered list, and `SI-S03` has positive controls for a hidden list and for a list that marks its current step. |
| `speech.unit.test.mjs` | `unit` | `SI-N01` to `SI-N05` controls for the walk, step text, current step, heading, status and list speech parsers the native test uses. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-L01` in the multi-step form example, Continue writes Step 4 of 5: Signature to the page's `role="status"` region while focus stays on Continue, and the indicator marks Signature current, with a control for a region without the status role. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `SI-V01` to `SI-V03` text contrast of the step labels, the heading's text and step numbers, and the counter numbers on their circles. `SI-V04` and `SI-V05` bar and counter circle contrast. `SI-V06` the current step is shown by the heading's numbers and the label's weight as well as color. `SI-V07` completed and not completed steps differ in lightness. `SI-V08` and `SI-V09` the bars and counter circles under emulated forced colors, with positive controls painted in `ButtonText`. `SI-V10` emulated forced colors keep the heading's numbers and the current label's weight and paint a completed step apart from one not completed, with positive controls for a completed bar filled or outlined in `ButtonText`. Each has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openStepIndicator` fixture. |
| `fit.mjs` | The fit check for the segments, the heading's parts, each shown label and each shown counter, and the long heading label `SI-R01` wraps. |
| `fixture.mjs` | The step indicator page server, its variants, the multi-step form consumer example, the plain HTML probe, the raw Twig markup and the CLI entry. |
| `known-issues.mjs` | The suite's known issues. |
| `paint.mjs` | The segment bar, counter circle and completed status paint checks, shared by the visual and Windows high contrast tests. |
| `speech.mjs` | The native speech parsers for the cursor walk, each step's text, the current state, the heading, the status announcement and the list announcement. |
| `steps.mjs` | Each story's steps, statuses and layout, the label and heading text a screen reader reaches, the locators and the runner that checks at 1280px, then at 320px. |
| `zoom.mjs` | The zoom driver: `openZoomedStepIndicator`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with each story's JSON data, chosen with the `variant` query parameter. A request without `?variant` renders `default`, which uses the template's default data. Fixtures never repair product behavior.

- Variants: `default`, `center-counters-sm`, `center-counters`, `center-no-labels`, `center`, `counters-sm`, `counters`, `no-labels` and `short`.
- Integrations: `multi-step-form` is a consumer example. It places the default story in a form above the page's own `role="status"` region and a Continue button. USWDS ships no script for the step indicator, so the example's own script moves the current step: it updates the classes, `aria-current`, the hidden status text and the heading, writes "Step N of M: <label>" to the status region and leaves focus on Continue.
- Probe: `/native-prerequisite` serves a bare page without USWDS assets, with an ordered list of three plain steps, the second marked `aria-current="true"`, and a level-4 heading, for the `SI-N00` prerequisites.
- Sentinels: the `#before-step-indicator` and `#after-step-indicator` buttons around each example.

## Notes

### Labels below the tablet width

`_usa-step-indicator.scss` sets each step label to `display: none` below 640px, so at 320px every list item is blank and the heading alone names the step and its position, as `SI-S04` checks at both widths. The labeled stories still mark the current item with `aria-current`, which `SI-S02` checks at both widths. `SI-S01`, `SI-V01` and the label part of `SI-V06` run at 1280px only, the checks at 320px skip the labels, and the counter checks run where the counters show.

### No-labels stories

The template sets `aria-current` only when `showLabels` is true and hides the segment list with `aria-hidden` only when `noLabels` is true. The `no-labels` and `center-no-labels` data set `showLabels` to false and never set `noLabels`, and their modifier hides the labels at every width. `SI-S03` accepts either repair: a hidden list, or a list that marks its current step.

### Shown text in fit checks

Both labels set `line-height: 1.1`, so each line's text box reaches about 2px above and 1px below its line, and a step label also holds its status text, which `.usa-sr-only` places off screen by design. `fit.mjs` wraps the shown text of the heading label and of each step label in an unstyled span, which does not change layout, so the shared fit check measures only the text a sighted reader sees. The clipping, overlap, paint and scrolling checks still run on the wrapped text.

### Counter circles

A not completed counter is a white fill and a gray ring laid over the gray bar, with a white gap around it. With the bar shown, the pixels its circle changes mix white over gray and gray over white, and in `firefox` and `webkit` the most frequent painted and most frequent behind color were both white. `paint.mjs` therefore hides every bar while it measures a circle, so `SI-V05`, `SI-V09` and `SI-W02` judge each circle against the page alone.

`fit.mjs` places each counter's circle from its segment's box and the circle's computed `left`, `top`, `width` and `height`, since a pseudo-element has no box of its own to read. The circle reaches above its segment by design, so only its sides are held to the segment.

### Completed steps in forced colors

Forced colors paint every bar and circle in the page color, so a completed step looks the same as one not completed. `SI-V10` and `SI-W03` screenshot the first completed segment, remove its completed class, screenshot it again and restore the class. The pixels that change must number at least 20, and their most frequent color must contrast at least 3:1 with what shows without the status, so a fix that fills the completed bar in a system color and a fix that outlines it both pass. The helper follows the same technique as `usa-in-page-navigation`'s forced-colors current state check, which uses `paintAddedByClass` from `#support/color.mjs`; sharing one helper needs a change to `paintAddedByClass`, which screenshots the parent of the element it changes rather than the element.

### Lanes not tested

- Keyboard (`K`), pointer (`P`) and touch (`T`): the step indicator has nothing to focus or operate. The multi-step form example's Continue button is the consumer's own control.
- Errors (`E`): the step indicator takes no input and shows no error.

### Behavior not registered as a known issue

Observed in `packages/usa-step-indicator/src`:

- The heading is always an `h4`, so a page whose outline needs another level must change the markup. `SI-S04` and `SI-N03` check level 4 as shipped.
- USWDS ships no script and no guidance for moving between steps, so a site that does so without a page load writes its own status message. `SI-L01` and `SI-N04` check the multi-step form example's.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SI-HEADING-WRONG-STEP` | USWDS defect | every environment | `SI-S04` |
| `SI-CURRENT-STATE-MISSING` | USWDS defect | every environment | `SI-S03` |
| `SI-SEGMENTS-FORCED-COLORS` | USWDS defect | every environment | `SI-V08`, `SI-V09`, `SI-V10`, `SI-W01`, `SI-W02`, `SI-W03` |
| `SI-STATUS-SPACE-MISSING` | USWDS defect | `macos-voiceover`, `windows-nvda` | `SI-N01` |
| `SI-HEADING-SPACE-MISSING` | USWDS defect | `windows-nvda` | `SI-N03` |
| `SI-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `SI-N05` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SI-V08`, `SI-V09`, `SI-V10` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project step-indicator/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the labels show. The step indicator has nothing focusable, so `SI-N00` to `SI-N03` and `SI-N05` start browsing at the before-control and move the screen reader cursor item by item until a step reaches the after-control or 24 steps pass. VoiceOver can present the list as a group, so the walk interacts once when a step speaks the list role before any step has read the first label. `SI-N05` requires the list role with the step count in the walk's speech, with the step labels removed first. The segment list sets `list-style: none`, from which WebKit drops the list role, so `SI-N05` is tagged `SI-VOICEOVER-UNSTYLED-LIST` in VoiceOver, and the `SI-N00` probe, whose list keeps its numbers, shows how each screen reader announces an ordered list. `speech.mjs` replaces the page heading and sentinel names with a marker, so they cannot supply a word, and gives the word "current" to the step whose text the same cursor action speaks, which covers NVDA saying it before the label and VoiceOver after it. `SI-N04` Tabs to Continue, checks DOM focus, presses Enter and reads the status announcement from the key's own capture.

In the first hosted run, both screen readers ran each step's status into its label, as "Personal informationcompleted" and "Signaturenot completed": the hidden status follows the label with only template whitespace, which the browser drops before the `position: absolute` span. `SI-STATUS-SPACE-MISSING` switches off `SI-N01` there, which still requires the status a word apart. `SI-N02` accepts a status run into its label, still requiring each label and status in order, since only the word "current" is its concern. NVDA also read the heading as "Step, 3, of 5Supporting documents", the flex row's two parts with no space between them, so `SI-HEADING-SPACE-MISSING` switches off `SI-N03` in NVDA. VoiceOver read "heading level 4 Step 3 of 5 Supporting documents". `speech.unit.test.mjs` replays both hosted walks.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the story, waits for the browser to follow the palette, runs the same bar, circle or completed status paint check as `SI-V08`, `SI-V09` or `SI-V10` in pixels without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The step indicator has nothing to focus or operate, takes no input and shows no media, so the keyboard, focus, pointer, input, error and media criteria are `not-triggered`, and 4.1.2 is `not-triggered` because it has no controls; the step status is covered under 1.3.1. USWDS ships no script that changes steps, so status messages (4.1.3) are `consumer-example`, checked on the multi-step form example. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS step indicator](https://designsystem.digital.gov/components/step-indicator/), [USWDS step indicator accessibility tests](https://designsystem.digital.gov/components/step-indicator/accessibility-tests/).
