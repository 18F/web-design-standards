# usa-list accessibility tests

Vitest and Playwright tests against the real `usa-list` Twig template and compiled USWDS CSS. The list has no JavaScript, so this is the minimum shape of a static-component suite: the rendered markup, the list roles and reading order in browsers, item contrast, reflow and text spacing at 320px, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "list/*"
```

This builds unchanged USWDS source, then runs every `list/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "list/chromium" -t LS-R01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `markup.unit.test.mjs` | `unit` | `LS-M01-template` raw Twig output has valid structure and unique IDs, with a duplicate attribute control. `LS-M01` the served page validates, with controls for an item outside a list, a list with non-item children and an implicitly closed item. `LS-M01-consumer` the nested consumer example validates, with a control for a list nested directly in its parent list. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `LS-N00` and `LS-N00-unmarked` prerequisites: the plain HTML probe, with and without markers, is announced as a list of three items. `LS-N01` the unordered and ordered lists are announced as lists of three items. `LS-N02` the unstyled list is announced as a list of three items. |
| `speech.unit.test.mjs` | `unit` | `LS-N01` and `LS-N02` controls for the speech parsers: the list announcement, the speech that belongs to each example and when a VoiceOver list group needs interaction. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `LS-O01` items and lists read in the order they are shown at 1280px and 320px and with nested lists, with a reversed order control. `LS-O02` ordered items are numbered from 1 upward in reading order. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `LS-R01` long and nested items wrap at 320px with every bullet and number beside its item, with controls for an item that cannot wrap, missing markers and a clipped marker. `LS-R02` text spacing keeps long and nested items readable with their markers at 320px and in the three-column layout, with a fixed-height item control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `LS-S01` the unordered, ordered and unstyled lists each expose a list of three list items. `LS-S01-nested` nested lists sit inside their parent item. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `LS-V01` item text in all three lists has at least 4.5:1 contrast with its background, with a pale item control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `LS-Z01` items and their markers fit at 200% zoom. `LS-Z02` at 400% zoom the columns stack and long and nested items fit with their markers visible, with controls for missing and clipped markers. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openList` fixture. |
| `fixture.mjs` | The list page server, its variants and integrations, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The list's known issues. |
| `fit.mjs` | The item fit and marker checks and the long item text (the shared `expectListItemsFit`, `expectMarkersBesideItems` and `lengthenFirstTextNode`, given the list's selectors), and the stacked-column check. |
| `speech.mjs` | The native speech parsers: the list announcement with its item count, read by `announcesListWithItems` from `#support/native/speech.mjs` with this fixture's text removed, and the speech of one example, which `segmentAwaitsInteraction` from the same module reads for group interaction. |
| `zoom.mjs` | The zoom driver: `openZoomedList` and `expectActualZoom`. |

## Fixtures

`fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). The sentinels are the `#before-list` and `#after-list` buttons around each example.

- Variants: `default` renders the upstream Twig template, which shows the unordered, ordered and unstyled lists side by side.
- Integrations: `nested` is a consumer example, not USWDS markup. The template has no nested list, but the `usa-list` mixin styles one, so it nests a plain list inside an item of each styled list type.
- `/native-prerequisite` is a bare page without USWDS assets: a heading and an ordinary three-item list. The `unmarked=1` query parameter adds `list-style: none` to it. The native prerequisites read this probe so a missing list role on the unstyled example can be attributed to the screen reader and browser or to USWDS.

## Notes

### Marker checks

Bullets and numbers are `::marker` boxes with no DOM geometry, so the shared `expectMarkersBesideItems` from `#support/layout.mjs` finds them in screenshot pixels: ink left of each item's first line of text, inside the space the marker can show in (the list's indent plus one more indent, bounded by the viewport and any clipping ancestor). Ink at the edge of that space means the marker is cut off. Controls remove the markers and clip them with the list.

Playwright's page screenshot ignores browser zoom and captures only the top-left part of the page, so the zoom project captures through Chromium's own screenshot command instead (`capturePageAtZoom` in `#support/pixels.mjs`).

### Accessibility tree versus WebKit

Playwright's `ariaSnapshot` computes roles itself. It does not model WebKit's rule that drops the list role from a list with `list-style: none` unless the list has an explicit `role="list"`, so `LS-S01` passes for the unstyled list in every browser project. Only VoiceOver in Safari observes that rule, which is why `LS-N02` exists.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `LS-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `LS-N02`, `LS-N00-unmarked` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project list/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Lists are not focusable, so each test moves the screen reader's own cursor from the before-control until it has read the three items after the example's heading. If VoiceOver presents the list as a group, the test interacts with it once. The speech after the heading and before the next heading must contain a list role with a count of three; heading and item text are removed first, because several of them contain the word "list".

Walking past an earlier list takes VoiceOver longer than the native project's 180 second default, so the ordered and unstyled tests set their own timeout.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The list has nothing to focus or operate, so keyboard, pointer and form criteria are `not-triggered`. A passing test establishes only its named example, never a whole criterion. Sources: [HTML lists](https://html.spec.whatwg.org/multipage/grouping-content.html#the-ul-element), [USWDS list](https://designsystem.digital.gov/components/list/).
