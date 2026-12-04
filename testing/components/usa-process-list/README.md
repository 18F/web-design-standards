# usa-process-list accessibility tests

Vitest and Playwright tests against the real `usa-process-list` Twig templates and compiled USWDS CSS. The process list has no JavaScript: it is an ordered list whose numbers are drawn in circles by CSS. The suite covers the rendered markup, the list and heading structure, the order steps and their numbers are shown and exposed in, step text and number contrast, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400% and text-only zoom, and NVDA and VoiceOver announcements on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "process-list/*"
```

This builds unchanged USWDS source, then runs every `process-list/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "process-list/chromium" -t PL-R01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-A01` axe reports no violations in each story. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-C01` each step heading in the default and custom-sizing stories names its step, as reviewed copy. |
| `markup.unit.test.mjs` | `unit` | `PL-M01-template` raw Twig output has valid structure and unique IDs, with a duplicate attribute control. `PL-M01` the served page validates, with controls for a step outside its list, a heading placed directly in the list and an implicitly closed step. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `PL-N00` prerequisite: the plain HTML probe is announced as a list of three items. `PL-N00-counted` prerequisite: the probe numbered by a `::before` counter is announced as a list with each number before its title. `PL-N01` each story is announced as a list of three items. `PL-N02` each step's number is read before its title. |
| `speech.unit.test.mjs` | `unit` | `PL-N01` and `PL-N02` controls for the speech parsers: the step list announcement, step numbers before titles, the speech that belongs to the example and when a VoiceOver list group needs interaction. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-O01` steps stack in source order and each number, title, description and nested list is shown in reading order at 1280px and 320px, with controls for reversed steps and a number shown after its title. |
| `reading-order.chromium.test.mjs` | `chromium` | `PL-O02` the accessibility tree exposes each step's number before its title, with controls for a number hidden by empty alternative text and a number that does not match its step. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-R01` long titles wrap at 320px with every number painted in a circle clear of the text, with controls for a title that cannot wrap, a circle over its title, a circle clipped by its list and a circle without a visible number. `PL-R02` text spacing keeps steps readable with their numbers at 320px with long titles and at 1280px, with controls for a fixed-height step and a title running over its description. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-S01` each story is one ordered list of three list items, with a control for a list without its role. `PL-S02` each default and custom-sizing step starts with a level 4 heading, with a control for a heading at another level. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `PL-V01` step titles, descriptions and nested items have at least 4.5:1 contrast with the page, with a pale description control. `PL-V02` each number has at least 4.5:1 contrast with its circle, with a pale number control. `PL-V03` forced colors keep numbers and step text readable, with a control for a number in the page color. |
| `visual.chromium.test.mjs` | `chromium` | `PL-V03-dark` forced colors with a dark palette keep numbers and step text readable. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `PL-W01` installed light and dark palettes keep numbers and step text readable in each story. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `PL-Z01` steps and their numbers fit from 125% to 200% zoom. `PL-Z02` long titles wrap at 400% zoom with every number visible, with controls for a circle without a visible number and a circle over its title. |
| `text-zoom.firefox.test.mjs` | `firefox` | `PL-Z03` titles and numbers double in size and steps fit at 200% text-only zoom, with a clipped description control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openProcessList` fixture. |
| `fixture.mjs` | The process list page server, its variants, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The process list's known issues. |
| `fit.mjs` | The step fit and circle geometry assertions, the circle measurement and the long title text. |
| `paint.mjs` | Number paint and contrast in pixels, step text contrast and the forced-colors check. |
| `assertions.mjs` | `expectStepsReadable`: fit, circles clear of text and painted numbers in one assertion. |
| `speech.mjs` | The native speech parsers: the example's speech, the step list announcement and step numbers before titles. |
| `zoom.mjs` | The zoom driver: `openZoomedProcessList` and `expectActualZoom`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). The sentinels are the `#before-process-list` and `#after-process-list` buttons around the `#process-list-example` container. There are no integrations.

- Variants: `default` renders the upstream Twig default story (headings, descriptions and a nested list in the first step), `custom-sizing` the story with extra-large headings and large light-weight descriptions, and `no-text` the story whose steps hold only a large title.
- `/native-prerequisite` is a bare page without USWDS assets: an ordinary ordered list of three steps, each a level 4 heading and a description. The `counted=1` query parameter numbers it the way the process list does, with `list-style: none` and a counter in each item's `::before`. The native prerequisites read this probe so a missing list role or number on a story can be attributed to the screen reader and browser or to USWDS.

## Notes

### Number circles

Each number is the item's absolutely positioned `::before`: a circle with a white fill, a border and a white `box-shadow` ring, positioned against the list. A pseudo-element has no DOM geometry, so `stepCircles` rebuilds each circle from the list's padding box and the resolved `left`, `top`, margins and size, and grows it by the ring. `expectCirclesClearOfText` requires every circle, ring included, to stay inside the viewport, uncut by any clipping ancestor and clear of every line of text.

`expectNumbersPainted` reads the number from screenshot pixels inside the square inscribed in the circle's inner edge: at least 15 CSS pixels must contrast 2:1 with the circle's fill. A bold "1", the narrowest number, covers 84 CSS pixels and a "2" covers 98 in Chromium and Firefox. The zoom project captures through Chromium's own screenshot command (`capturePageAtZoom` in `#support/pixels.mjs`), because Playwright's page screenshot ignores browser zoom.

### Tight title line boxes

Titles set a tight line height (1.1 in the default story, and 0.9 from `line-height-sans-1` in the custom-sizing and no-text stories), so their glyphs extend a few pixels above the item they belong to. Fit checks therefore use `expectBlockTextFits` from `#support/layout.mjs`, which lets text extend above or below its own box and checks overlap between lines of text directly, instead of `expectLabelsFit`, which would report those glyphs as clipped. `expectStepsFit` runs it twice: with each step as a block, so no step's text overlaps another step's, and with each title, description and nested item as a block, so the parts of one step stay apart too. Lines of the same part are never compared with each other, since a title's tight line height packs its own lines that close by design.

### Forced colors connector

The gray line between circles is each item's left border, and the last item's border is transparent. Forced colors repaint every border in the text color, so in Chromium and Firefox the line also runs down the last step. It only decorates the steps, and no check asserts its color.

### No-text titles

The no-text story's titles are `p` elements with the heading class, since each step holds nothing for a heading to introduce. `PL-S01` asserts that outline, and `PL-S02` and `PL-C01` cover only the stories with headings.

### Accessibility tree versus WebKit

Playwright's `ariaSnapshot` computes roles itself. It does not model WebKit's rule that can drop the list role from a list with `list-style: none`, and it reports a native heading's level from its tag. `PL-S01` therefore passes in every browser project, and only VoiceOver in Safari observes the WebKit rule, which is why `PL-N01` and the counted probe exist. `PL-O02` reads the number from Chromium's accessibility tree through the DevTools protocol (`axText` in `#support/accessibility-tree.mjs`). The generated `::before` text sits under an ignored node, which `axText` replaces with its children.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `PL-LIST-ROLE-MISSING` | USWDS defect | `macos-voiceover` | `PL-N01` |
| `PL-STEP-NUMBER-MISSING` | USWDS defect | `macos-voiceover` | `PL-N02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `PL-V03` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project process-list/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Steps are not focusable, so each test moves the screen reader's own cursor from the before-control until it has read the three step titles, reached the after-control or taken 30 moves. If VoiceOver presents the list as a group, the test interacts with it once. `PL-N01` requires a list role with a count of three in the speech before the first title, since the first default step holds a nested list of three items; the fixture text is removed first, because it contains the word "list". `PL-N02` requires the last number spoken before each title to be that step's number, after list counts, heading levels and item positions are removed.

In the first process list run, VoiceOver read the counted probe as a list with each number before its title, but read every story's first title with no list before it and no step number anywhere, so `PL-LIST-ROLE-MISSING` and `PL-STEP-NUMBER-MISSING` switch off `PL-N01` and `PL-N02` there. The probe's `::before` is inline, the component's `position: absolute` and `display: flex`. NVDA read every story as a list with its numbers.

In CI, VoiceOver took longer than the native project's 180 second default to walk about ten cursor moves of the list suite. The process list needs more moves, and the default story speaks a long description on several of them, so every story test sets a 300 second timeout. In the first process list run, a default story test took 198 seconds in VoiceOver.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens one story in a headed Chromium page, waits for the browser to follow the palette, runs the same number and step text checks as `PL-V03` without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The process list has nothing to focus or operate, so keyboard, pointer and form criteria are `not-triggered`. Its numbers are text, so their contrast is a text contrast check, and the circles and connecting line only decorate them, so non-text contrast is `not-triggered`. A passing test establishes only its named example, never a whole criterion. Sources: [HTML ordered lists](https://html.spec.whatwg.org/multipage/grouping-content.html#the-ol-element), [USWDS process list](https://designsystem.digital.gov/components/process-list/).
