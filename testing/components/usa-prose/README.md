# usa-prose accessibility tests

Vitest and Playwright tests against the real `usa-prose` Twig template and compiled USWDS CSS. Prose has no JavaScript: `.usa-prose` only styles the headings, paragraphs, lists and table placed inside it. So the suite checks the example as a reader meets it: the rendered markup, the heading outline, nested lists and table structure in browsers, text contrast, reading order, reflow and text spacing at 320px, browser zoom up to 400%, text-only zoom, and the heading levels NVDA and VoiceOver announce on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "prose/*"
```

This builds unchanged USWDS source, then runs every `prose/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "prose/chromium" -t PR-R01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `PR-A01` Axe reports no violations at 1280px and 320px. |
| `markup.unit.test.mjs` | `unit` | `PR-M01-template` raw Twig output has valid structure and unique IDs, with a duplicate attribute control. `PR-M01` the served page validates, with controls for a style element inside a div, an item outside a list, an implicitly closed paragraph, a missing closing tag and a duplicate ID. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `PR-N01` the screen reader cursor reads the five sample headings with levels 1 to 5. |
| `speech.unit.test.mjs` | `unit` | `PR-N01` controls for the heading parser: NVDA and VoiceOver word order, a heading without its level, a longer heading containing a shorter one's text, a level 4 heading in place of level 5 and heading text completed by the role word, and an end check pair for speech before and at the after-control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `PR-O01` headings, paragraphs, lists and the table, and the items of every list, are shown in reading order at 1280px and 320px, with reversed section and reversed list controls. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `PR-R01` at 320px headings, paragraphs and list items wrap inside the viewport, unclipped and clear of each other, with every marker beside its item, and the caption and every table cell stay readable, with controls for a paragraph that cannot wrap, a fixed-height paragraph, a table wider than the viewport, a table in a scroll container paired with a container wider than the viewport, a table in a container that hides its overflow and missing markers. `PR-R02` text spacing keeps every block readable and clear of the others at 1280px, and at 320px keeps the text wrapped inside the viewport, unclipped and clear of each other, and every part of the table readable, with a fixed-height paragraph control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `PR-S01` the sample headings, read with `snapshotHeadings` from `#support/accessibility-tree.mjs`, run from level 1 to level 5 without skipping a level, with a skipped-level control. `PR-S02` the nested bulleted and numbered lists sit inside their parent items, with a control for a list moved out of its item. `PR-S03` the table is named by its caption, with column headers and a row header in each row, with a control for row headers turned into plain cells. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `PR-V01` every heading, paragraph, list item, the caption and every table cell has at least 4.5:1 contrast, with a pale cell control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `PR-Z01` every block and marker fits from 125% to 200% zoom, with a fixed-height paragraph control. `PR-Z02` at 400% zoom headings, paragraphs and list items wrap inside the viewport, unclipped and clear of each other, with their markers, and the caption and every table cell stay readable, with controls for a paragraph that cannot wrap, a fixed-height paragraph and missing markers. |
| `text-zoom.firefox.test.mjs` | `firefox` | `PR-Z03` every block and marker fits at 200% text-only zoom, with controls for a fixed-height paragraph and unzoomed text. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openProse` fixture. |
| `fixture.mjs` | The prose page server, its variant, the raw Twig output and the CLI entry. |
| `known-issues.mjs` | The prose example's known issues. |
| `fit.mjs` | The fit check for every block, the reflow check for the text at 320px and 400% zoom, the table check and the marker check. |
| `headings.mjs` | The sample's headings and levels, shared by the semantics and screen reader checks. |
| `speech.mjs` | The native speech parser: the sample headings spoken with their levels, and the end of the example. |
| `zoom.mjs` | The zoom driver: `openZoomedProse` and `expectActualZoom`. |

## Fixtures

`fixture.mjs` serves one page, chosen with the `variant` query parameter (default `default`). The example sits in the `#prose-example` wrapper, which every check's selectors are scoped to, between the `#before-prose` and `#after-prose` sentinel buttons, and the shared page shell keeps `main` at most 40rem wide.

- Variants: `default` renders `packages/usa-prose/src/usa-prose.twig`, which only includes `packages/usa-type-setting/src/usa-type-setting.twig`. It shows a line length example, one paragraph under the demo heading "Line length", and a spacing example under "Spacing": the sample with headings from level 1 to level 5, an intro paragraph, body paragraphs, a bulleted list nested three levels deep, a numbered list with a nested list and a bordered table with a caption and row headers. The template ends with a style element that paints every element in the spacing example white.
- Integrations: none. Prose wraps whatever text a site writes, and the shipped example already holds every element `.usa-prose` styles.

## Notes

### Text fit check

Headings are set at line height 1.2, so their glyphs reach up to 2px above their line box: "Page heading" paints from 350.9 to 399.9px in a box from 352.9 to 399.8px in Chromium. That is not clipping, but the shared label check rejects text more than 1px outside its own box. `expectProseFits` and `expectTextReflows` therefore use `expectBlockTextFits` from `#support/layout.mjs`, which holds text to its block's width only and checks overlap between the text of different blocks directly. Blocks never contain one another: the checks take the top-level list items, whose text includes their nested lists. `expectProseFits` covers every block, the table's caption and cells included. `expectTextReflows`, the reflow check at 320px and 400% zoom, covers the headings, paragraphs and list items only, and also holds every list item, nested ones included, inside the viewport with `expectInsideViewport`.

### Table at 320px

At 320px wide and at 400% zoom, text and table are checked separately. A data table may scroll inside its own container, so `expectTableReachable` finds the caption and cells wherever the table sits in its prose section and accepts one that lies outside the viewport inside a horizontal scroll container that lies inside it, such as the `.usa-table-container--scrollable` that `.usa-prose` styles. An ancestor that hides its overflow fails the check when it cuts off a cell or container. USWDS sets `overflow-x: hidden` on body (`packages/uswds-elements/src/styles/_body.scss`), so anything past the right edge of the page is cut off rather than scrollable. Keeping the table in its own tests lets the heading, paragraph and list checks run while the table's known issue is switched off.

At 320px the table spans 16 to 357px, so the Year column (290 to 356px) runs past the right edge and its years are cut off ("1776" spans 306 to 340px). Text spacing widens the table to 414px: the Description column (180 to 338px) is partly cut off and the Year column (338 to 413px) entirely. These widths hold within 1px in Chromium, Firefox and WebKit on macOS and in Firefox and WebKit on Linux. Linux Chromium sets the text a little wider, so its table ends at 363px, or 420px with text spacing. A fix for `PR-TABLE-CLIPPED` has to cover text spacing too.

### Markup checks

The raw Twig output passes `PR-M01-template` because the style element sits at the top level of the fragment, where the validator has no parent to check it against. Only the served page shows where it lands (`PR-M01`, `PR-STYLE-ELEMENT-IN-BODY`).

### Marker checks

Bullets and numbers are found in screenshot pixels by the shared `expectMarkersBesideItems` from `#support/layout.mjs`, given every list item in the example and naming each by its closest `ul` or `ol`. The zoom project captures through Chromium's own screenshot command (`capturePageAtZoom`), because Playwright's page screenshot ignores browser zoom.

### Lanes not run

- Keyboard (`K`), pointer (`P`) and touch (`T`): nothing in the example is focusable or operable.
- Errors (`E`) and status (`L`): the example takes no input and has no live region.
- Reviewed copy (`C`): the text is sample copy that each site replaces with its own.
- Windows high contrast (`W`): the example has no controls, icons or focus rings for a palette to hide.

### Behavior not registered as a known issue

Observed in `packages/usa-type-setting/src/usa-type-setting.twig`, the sample every prose check reads. Its demo headings, its demo classes and what its style element paints belong to the documentation story rather than to `.usa-prose`:

- The demo headings "Line length" and "Spacing" are level 3 headings outside the prose sections, so on the served page the fixture's level 1 heading is followed by a level 3 heading and the sample's own level 1 heading follows "Spacing". `PR-S01` checks the sample's outline only.
- The demo classes `usa-line-length-example`, `site-preview-heading`, `typography-example` and `example-spacing` are not in the compiled `uswds.css`. The style element's `.example-spacing *` rule paints every element in the spacing example white, so the section's `bg-primary-lighter` tint shows only in the gaps between blocks.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `PR-STYLE-ELEMENT-IN-BODY` | USWDS defect | every environment | `PR-M01` |
| `PR-TABLE-CLIPPED` | USWDS defect | every environment | `PR-R01`, `PR-R02`, `PR-Z02` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project prose/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Nothing in the example is focusable, so `PR-N01` moves the screen reader's own cursor from the before-control, one step at a time, until it has read the five sample headings, reached the after-control or taken 26 steps. Each step that speaks a sample heading must also speak "heading level" with the right number. NVDA speaks the role before the text and VoiceOver after it, and the role is removed before the text is matched, so the word "heading" never completes "Page heading". The h4 and h5 share their text, so only their levels tell them apart.

The walk passes two demo headings and five paragraphs, which NVDA may read as several lines each. VoiceOver took longer than the native project's 180 second default for a shorter walk in the list suite, so the test sets its own timeout. That timeout is an estimate until the lane runs.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). Prose has nothing to focus or operate, and the example has no images, media, form fields or links, so keyboard, pointer, form and media criteria are `not-triggered`. Headings and labels is `shared`: the checks show the heading levels and the table's names, and whether heading and caption text describe their content is left to each site, which writes it. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS prose](https://designsystem.digital.gov/components/prose/), [HTML sections and headings](https://html.spec.whatwg.org/multipage/sections.html#headings-and-outlines).
