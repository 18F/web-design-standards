# usa-tag accessibility tests

Vitest and Playwright tests against the real `usa-tag` Twig template and compiled USWDS CSS. The tag is one span of styled text with no JavaScript, so this is a static content suite. It covers the default and big stories and a long tag made from each: the rendered markup, the tag text as plain page text in the accessibility tree and without author styles, text contrast in the page, in forced colors and in Windows high contrast, reflow and text spacing at 320px, whether a wrapped line's background covers the text above it, browser zoom up to 400% and text-only zoom, and the NVDA and VoiceOver reading on hosted runners. Desktop checks run at 1280px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "tag/*"
```

This builds unchanged USWDS source, then runs every `tag/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "tag/chromium" -t TG-R01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TG-A01` axe reports no violations for each story and for its long tag at 320px, with a control for a pale tag background. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `TG-W01` in the installed light and dark palettes, default and big tag text keeps at least 4.5:1 contrast with its background. |
| `markup.unit.test.mjs` | `unit` | `TG-M01-template` raw Twig output has valid structure and unique IDs, with a duplicate attribute control. `TG-M01` the served story and its long tag validate, with controls for a block inside the tag, a tag closed after its parent and a repeated ID. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TG-O01` without author CSS the tag is visible real text read between the buttons around it, with a control for a tag drawn as an image of text. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TG-R01` a long tag wraps onto several lines inside the viewport at 320px, with a control for a tag that cannot wrap. `TG-R02` text spacing keeps the story's tag text readable inside its background at 1280px, and the long tag wrapping at 320px with no line covering the text above, with a control for a fixed-height container. `TG-R03` each line of a long tag leaves the text above it uncovered at 320px, with a control for line backgrounds padded up over the line above and a control for overlapping lines with no descenders below them. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TG-Z01` the story's tag and its long tag fit from 125% to 200% zoom, and each line of the long tag leaves the text above it uncovered. `TG-Z02` the long tag wraps inside the viewport at 400% zoom, with a control for a tag that cannot wrap. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `TG-N00` prerequisite: browse navigation announces a plain span of text between the buttons. `TG-N01` browse navigation announces the tag text between the buttons around it. |
| `semantics.chromium.test.mjs` | `chromium` | `TG-S02` Chromium's accessibility tree carries the tag's words in any letter case, with a pair control for another letter case and missing text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TG-S01` the tag text is plain page text with no role in the accessibility tree, with controls for a tag hidden from the tree and a tag drawn as an image of text. |
| `speech.unit.test.mjs` | `unit` | `TG-N01` controls for the speech parser in `speech.mjs` and the native check's decision: tag text read before the after-control passes, in one step with the after-control or across two steps; the buttons alone, tag text after the after-control and speech that never reaches it fail. |
| `text-zoom.firefox.test.mjs` | `firefox` | `TG-Z03` at 200% text-only zoom the tag text doubles and fits, the long tag wraps, and each line of the long big tag leaves the text above it uncovered, with a control for a tag held to its unzoomed height. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TG-V01` tag text has at least 4.5:1 contrast with its background, with a pale background control. `TG-V02` in forced colors tag text has at least 4.5:1 contrast with its background, with a control for text painted the color of its background. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTag` fixture. |
| `fixture.mjs` | The tag page server, its variants, the long tag, the plain HTML probe, the raw Twig markup and the CLI entry. |
| `fit.mjs` | The tag fit check, the long tag wrap check and the uncovered text check for a wrapped tag's lines. |
| `known-issues.mjs` | The suite's known issues. |
| `speech.mjs` | The native speech parser: the speech read for the tag before the after-control. |
| `zoom.mjs` | The zoom driver: `openZoomedTag` and `expectActualZoom`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON file between the `#before-tag` and `#after-tag` sentinels. Fixtures never repair product behavior.

- Variants: `default` renders the "Info" tag and `big` the "Big" tag with `usa-tag--big`. There are no integrations.
- The `long=1` query parameter appends words to the story's title through the template's own `title` parameter, so the tag is long enough to wrap across several lines at 320px. Its commas, semicolon, parentheses, Q and Ç reach below the baseline, into the band the next line's background covers. The axe, markup, reflow, zoom and text-only zoom checks use it.
- `/native-prerequisite` is a bare page without USWDS assets: one ordinary span of text between the same sentinels. `TG-N00` reads it, so a tag the screen reader skips can be attributed to the screen reader and browser or to USWDS.

## Notes

### Uppercase text

`_usa-tag.scss` sets `text-transform: uppercase` through `u-text("white", "uppercase")`. Playwright's accessibility snapshot reads the DOM text, `text: Info`. Chromium's own accessibility tree, read with `axText`, carries the transformed text, `INFO` and `BIG`, which screen readers get. Letter case carries no information in a tag, so `TG-S02` compares words without case, and its pair control accepts lowercase and rejects a hidden tag.

### Lanes not run

- Keyboard (K), pointer (P) and touch (T): the tag has nothing to focus, press or tap, so those criteria are `not-triggered`.
- Status (L): the tag is static text and never changes on its own.
- Copy (C): the stories' "Info" and "Big" are placeholder text that each site replaces, so no reviewed wording guards them.
- Errors (E): the tag takes no input and shows no error.

### Wrapped lines

`_usa-tag.scss` sets no `line-height` on `.usa-tag` or `.usa-tag--big`, so the tag inherits 1.15 from the page: 17.1px for the default tag and 19.5px for the big tag. Each line's background spans the font's content area plus 1px of padding, which is taller, and CSS paints an inline element line by line, background then text. When a long tag wraps, each line's background overlaps the line above by 2.6px in `chromium` and `webkit` and 3.6px in `firefox` for the default tag, and 4.5px in all three for the big tag, and covers the descenders there. In the big tag, commas then read as periods, the semicolon as a colon and Q as O; the default tag loses the tips of the same marks and of the cedilla. Uppercase letters without descenders stay clear of the overlap, which the `TG-R03` positive control shows.

`expectWrappedTextUncovered` paints the page the tag's gray and captures the tag twice, as shipped and with its background removed. The text sits on the same gray both times, so the captures differ only where a later line's background covers text. At 320px in the Linux browsers, the next line's background covers 6 to 22 text pixels of the default long tag and 66 to 104 of the big one. Under tab zoom the default tag first loses text at 150% and the big tag at 125%. At 200% text-only zoom the big tag's overlap grows to 7px and covers 149 text pixels in Linux Firefox, but the default tag's overlap grows only to 4.2px while its text doubles, and it covers none of the long tag's text in Linux Firefox and 14 pixels in macOS Firefox, so `TG-Z03` checks only the big tag for covered text. Under text spacing the line height is 1.5, which leaves a gap of 1.4 to 3.3px between the line backgrounds in all three browsers, so nothing is covered.

### Behavior not registered as a known issue

Observed in `packages/usa-tag/src/styles/_usa-tag.scss` and the browsers:

- A wrapped tag has its horizontal padding only at its start and end, so its middle lines start flush with the background's edge. No text is clipped.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `TG-WRAPPED-TEXT-GLYPH` | USWDS defect | every environment | `TG-R03`, `TG-Z01`, `TG-Z03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `TG-V02` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project tag/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

The tag is not focusable, so each test moves the screen reader's own cursor from the before-control until it reaches the after-control, for up to 6 steps. The tag's speech is everything read before "After tags", with the fixture's button and heading text removed, and must contain the tag's text in any letter case.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the default or big story in a headed Chromium page, waits for the browser to follow the palette, measures the tag text against the background it paints, without browser forced-color emulation, and restores the original theme. Playwright WebKit matches `forced-colors: active` without replacing colors, so `TG-V02` is switched off there by `WEBKIT-FORCED-COLORS`, and this lane is the real evidence.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The tag has nothing to focus or operate, shows no media and takes no input, so keyboard, pointer, media and form criteria are `not-triggered`. Its gray background adds no information to its text, so use of color (1.4.1) and non-text contrast (1.4.11) are `not-triggered`. Images of text (1.4.5) is `component`, since `TG-O01` shows the shipped text is real text. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS tag](https://designsystem.digital.gov/components/tag/), [CSS text-transform](https://drafts.csswg.org/css-text/#text-transform-property).
