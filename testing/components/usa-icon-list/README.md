# usa-icon-list accessibility tests

Vitest and Playwright tests against the real `usa-icon-list` Twig template, its five stories' parameter files and compiled USWDS CSS and sprite. The icon list has no JavaScript and nothing to focus, so this is a static-content suite: the rendered markup, the list role, hidden icons and item text in the accessibility tree, reading order, item text and icon contrast, the do and don't icon shapes, forced colors, reflow and text spacing at 320px, browser zoom up to 400%, the reviewed copy of each item, NVDA and VoiceOver reading on hosted runners and installed Windows high contrast palettes. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "icon-list/*"
```

This builds unchanged USWDS source, then runs every `icon-list/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "icon-list/chromium" -t IL-V02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `IL-A01` axe reports no violations in every story. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | Reviewed copy. `IL-C01` each title in the two rich stories describes the paragraph below it, and no two items share a paragraph. `IL-C02` the default story's words say which items to do and which to avoid, with the check and cancel icon each item shows. |
| `markup.unit.test.mjs` | `unit` | `IL-M01-template` raw Twig output for every story has valid structure and unique IDs, with a duplicate attribute control. `IL-M01` each served story validates, with controls for an item outside a list, an icon directly in the list and an implicitly closed item. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `IL-N00` and `IL-N00-unmarked` prerequisites: the plain HTML probe, with and without markers, is announced as a list of three items. `IL-N01` the default story is announced as a list of three items. `IL-N02` its items are read in order as their text with no image announced. |
| `speech.unit.test.mjs` | `unit` | `IL-N01` and `IL-N02` controls for the speech parsers: the shared list announcement check fed this page's heading and controls, which items belong to the list and in what order, and a spoken image role. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `IL-O01` items read in the order they are shown at 1280px and 320px in every story. `IL-O02` each title in the rich stories is shown above its paragraph. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `IL-R01` items wrap with each icon beside its first line at 320px, with controls for text that cannot wrap, an icon stacked above its text and an icon beside the last line. `IL-R02` text spacing keeps every item readable with its icon beside it at 320px and, in the rich stories, each title's text above its paragraph's, with controls for a fixed-height item and a title of fixed height. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `IL-S01` each story exposes a list of its items, each holding only its text or a level 3 title heading and a paragraph. `IL-S02` every icon is hidden and each item exposes exactly the text it shows, with controls for an exposed icon and hidden item text. |
| `semantics.chromium.test.mjs` | `chromium` | `IL-S03` Chromium's accessibility tree ignores every icon and exposes each item's shown text, with the same two controls. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `IL-V01` item text has at least 4.5:1 contrast, with a pale text control. `IL-V02` every icon paints with at least 3:1 contrast with the page, with pale and missing icon controls. `IL-V03` the default story's do and don't icons differ in shape, with a control that draws the don't icon with the do shape. `IL-V04` forced colors keep every icon visible, with a control that paints icons the page color. |
| `visual.chromium.test.mjs` | `chromium` | `IL-V04-dark` forced colors keep every icon visible with a dark palette, with a control that paints icons black. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `IL-W01` in the installed light and dark palettes, the default story's three icons keep 3:1 contrast and the don't icon keeps its own shape. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `IL-Z01` icons, titles and text grow at least as much as the zoom and fit, with each icon beside its first line, from 125% to 200% zoom, with a control for an icon sized to the viewport. `IL-Z02` items wrap with every icon visible beside its text at 400% zoom, with controls for text that cannot wrap and a missing icon. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openIconList` fixture. |
| `fixture.mjs` | The icon list page server, its variants, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The icon list's known issues. |
| `fit.mjs` | The item fit assertion, the icon beside its first line assertion and the title text above paragraph text assertion. |
| `paint.mjs` | Icon ink, color and contrast from screenshot pixels, the do and don't shape comparison and the forced colors icon check. |
| `speech.mjs` | The native speech parsers: the items read between the sentinels, in order, and a spoken image role. |
| `zoom.mjs` | The zoom driver (`openZoomedIconList` and `expectActualZoom`), item icon and font sizes and the check that they grow with the zoom. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`), each rendered from `usa-icon-list.twig` with that story's own parameter file. The sentinels are the `#before-icon-list` and `#after-icon-list` buttons around `#icon-list-example`. The sprite is served from `./img/`, where the template points.

- Variants: `default` (green check circles and a red cancel circle marking two things to do and one to avoid), `custom-rich` (large green icons with level 3 titles and paragraphs), `custom-size` (large blue icons with a bold lead-in), `rich` (ink icons with level 3 titles and paragraphs) and `simple` (four primary icons, colored at the list level).
- Integrations and configurations: none.
- `/native-prerequisite` is a bare page without USWDS assets: a heading and an ordinary three-item list. The `unmarked=1` query parameter adds `list-style: none` to it. The native prerequisites read this probe so a missing list role on the icon list can be attributed to the screen reader and browser or to USWDS.

## Notes

### Icon paint

The icons are inline SVGs that draw a sprite symbol in `currentColor`, so their contrast is measured in pixels, not from CSS. `paint.mjs` screenshots each icon's box with a 3px ring of page around it, takes the ring's most frequent color as the page, counts the pixels inside the box with at least 1.5:1 contrast with it (a 24px icon paints about 290; fewer than 40 counts as no icon) and measures the one with the most contrast. The zoom project captures through Chromium's own screenshot command (`zoomedCapture` in `#support/pixels.mjs`), because Playwright's screenshot ignores browser zoom.

### Dark forced colors

`IL-V04` runs Chromium's and Firefox's light forced palette. Chromium also emulates a dark forced palette when the page prefers a dark color scheme, and `IL-V04-dark` first requires `Canvas` to resolve to black (`expectDarkCanvas` in `#support/forced-colors.mjs`); Firefox keeps its light palette, so the dark check runs in Chromium only. `IL-W01` in the installed dark palette is the real evidence.

### Do and don't shapes

The default story marks its items with a green check circle and a red cancel circle. `IL-V03` and `IL-W01` compare the icons' ink masks: the two check icons must differ by at most 5% of their pixels and each from the cancel icon by at least 10%, the smallest difference over a one-pixel shift either way, because Firefox can draw the same symbol one pixel apart.

### Accessibility tree versus WebKit

Playwright's `ariaSnapshot` computes roles itself. It does not model WebKit's rule that drops the list role from a list with `list-style: none` unless the list has an explicit `role="list"`, so `IL-S01` passes in every browser project. Only VoiceOver in Safari observes that rule, which is why `IL-N01` exists. Chromium's own accessibility tree, which NVDA reads, keeps the list role on every story's list.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `IL-RICH-TITLE-MISMATCH` | USWDS defect | every environment | `IL-C01` |
| `IL-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `IL-N01`, `IL-N00-unmarked` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `IL-V04` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project icon-list/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Lists are not focusable, so each test moves the screen reader's own cursor from the before-control, at most 10 steps, until it has read the three items or reached the after-control. If VoiceOver presents the list as a group, the test interacts with it once. `IL-N01` checks the list role and its count with `announcesListWithItems` from `#support/native/speech.mjs`, whose pattern needs "list" or "list with" right before "3 items", or "3 items list", so "Icon list test", "Before icon lists" and "After icon lists" cannot satisfy it. `speech.mjs` removes the item text and the fixture text only before looking for an image role, so an item that mentions an image is never read as one.

`IL-VOICEOVER-UNSTYLED-LIST` was registered before any hosted VoiceOver run of this suite. It is inferred from the list suite, where VoiceOver read the same plain HTML probe list with `list-style: none` without its list role, and from the unstyled-list mixin both components share. Dispatch the workflow with `run_known_bugs` for `icon-list` to confirm it: if `IL-N01` passes on VoiceOver, delete the entry and its tags.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the default story in a headed Chromium page, waits for the browser to follow the palette, runs the same icon paint and shape checks as `IL-V03` and `IL-V04` in pixels without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The icon list has nothing to focus or operate and shows no media, so keyboard, pointer, focus, media and form criteria are `not-triggered`. Its icons are decorative beside real text, so non-text content (1.1.1) is shown by the icons staying hidden and the words carrying the meaning, and use of color (1.4.1) by the do and don't icons differing in shape and words. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS icon list](https://designsystem.digital.gov/components/icon-list/).
