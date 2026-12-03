# usa-icon accessibility tests

Vitest and Playwright tests against the real `usa-icon` Twig templates, the compiled USWDS CSS and the built icon sprite. They cover the icon gallery and sizes stories and two consumer examples, a meaningful icon named by text and icon-only controls: the rendered markup, hidden and named icons, icon paint at 3:1 contrast idle and hovered, forced colors and Windows high contrast, the stories' text at 320px wide and with increased text spacing, reading order, icon size and clipping and the sizes story's text from 125% to 400% browser zoom, icon size at 200% text-only zoom, and NVDA and VoiceOver announcements on hosted runners. The gallery story's filter field, copy buttons and live regions are tested too: keyboard and pointer operation, taps, target size, names, focus rings, text contrast and the count and copied message status. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "icon/*"
```

This builds unchanged USWDS source, then runs every `icon/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "icon/chromium" -t IC-V01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-A01` axe reports no violations in both stories and both consumer examples. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-K01` Tab and Shift+Tab visit the gallery's filter field and all 243 copy buttons in order and leave the gallery. `IC-K02` Enter and Space on a copy button each show the copied message in its tile and keep focus there. `IC-K03` typing in the filter field shows only the icons whose name or keywords match without navigating, opening a window or moving focus, and Tab then skips the hidden tiles. `IC-K04` focusing the filter field or a copy button copies, filters and navigates nothing. Controls for a copy button left out of the Tab order, one without its click handler, a filter field without its keyup handler and a copy on focus. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-L01` the gallery's count is a polite live region that gives the number of icons the filter shows. `IC-L02` every tile's message holder is an assertive live region, and a click on the first, middle or last copy button shows the copied message in that tile alone, removing the one before. Controls for a count without `aria-live`, a count the filter never updates and a message holder without `aria-live`. |
| `markup.unit.test.mjs` | `unit` | `IC-M01-template` raw Twig output for both stories has valid structure and unique IDs, with a duplicate attribute control. `IC-M01` each served story validates, with a control for a header cell outside a table row. `IC-M01-consumer` each consumer example validates, with a duplicate title ID control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `IC-N00` prerequisite: a plain inline SVG named with `aria-label` is announced with its name and image role. `IC-N01` the sizes story's paragraphs are read with no image announced. `IC-N02` each meaningful icon is announced with its name and image role. `IC-N03` Tab to each icon-only control announces its name and button or link role, with no unavailable state and no image. |
| `speech.unit.test.mjs` | `unit` | `IC-N01` to `IC-N03` controls for the speech parsers in `speech.mjs`: the image name and role apart from other images, a role spoken on its own step, paragraphs read without an image, and an icon-only control's name and role with no unavailable state or image. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-O01` the gallery's label, count and tiles are shown in reading order at 1280px, three tiles to a line, and the sizes story's paragraphs, caption and table rows top to bottom. `IC-O01-narrow` the gallery at 320px, one tile to a line. Controls for a tile shown out of order and a caption below its table. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-P01` a mouse press copies nothing until release on the copy button, and a release away cancels. `IC-P02` and `IC-P02-narrow` the filter field and every copy button are at least 24px or spaced apart, at 1280px and at 320px. `IC-P03` the filter field's name contains its visible label and each copy button's name contains the icon name it shows. Controls for a copy on mousedown, a copy button covered by another layer and a filter field without its label. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-R01` at 320px the text of both stories (the gallery's filter label, count, hint and tiles, and the sizes story's paragraphs, caption and table cells) is painted, unclipped, not overlapping and inside the viewport, or inside a scroll container that is, with no horizontal scrolling, with a control for a gallery tile pulled past the left edge and a control that accepts the sizes table in a scroll container and rejects one wider than the viewport. `IC-R02` with increased line, paragraph, letter and word spacing at 1280px the same text stays unclipped, not overlapping and inside its tile and the viewport, with a control for a paragraph held to one short line. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-S01` every decorative icon in both stories and the controls example is hidden from the accessibility tree and not focusable. `IC-S02` each meaningful icon is an image named by its text. `IC-S03` each icon-only control is named by its own text. `IC-S04` the gallery's filter field is the one text box named by its visible label. `IC-S05` every icon has a region named for it holding one copy button. `IC-S06` the sizes table is named by its caption, with four column headers and a row header for each size. Each check has a control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `IC-T01` a tap focuses the filter field and copies nothing, and a tap on a copy button shows the copied message in its own tile only, with a control for a copy button that cancels its touches. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `IC-T02` a touch press copies nothing until release on the copy button, and moving off before release cancels, with a control for a copy on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `IC-V01` every icon paints its symbol with at least 3:1 contrast with the background around it, with controls for a pale icon and a missing symbol. `IC-V01-hover` the same, in the hovered text color, for the icons of the first, middle and last gallery tile and both icon-only controls under the pointer, with controls for a link that turns pale on hover and a link icon that keeps its idle color. `IC-V02` forced colors keep every icon painted in its own text color, with a control for a fixed fill. `IC-V03` keyboard focus paints a ring on the filter field and the first, middle and last copy button, with a control for a filter field without one. `IC-V04` each of those rings has at least 3:1 contrast, with a control for a ring colored like its surroundings. `IC-V05` the gallery's label, count, hint, every icon name and the first tile's copied message, and the sizes story's paragraphs, caption, column headers and code, have at least 4.5:1 contrast, with a control for a pale icon name. `IC-V05-hover` the same for the icon name and copied message of the first, middle and last tile under the pointer, with a control for a name that fades on hover. `IC-V06` the filter field's border has at least 3:1 contrast, with a control for a pale border. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `IC-W01` in the installed light and dark palettes, every icon in both stories and both consumer examples paints its symbol in its own text color with at least 3:1 contrast. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `IC-Z01` every icon stays sized to its text or its size class, unclipped and painted, and the sizes story's text fits, from 125% to 200% zoom, with controls for a squeezed icon, an icon cut off by its paragraph, a pale icon at 200%, a pale last gallery icon at 125% and story text cut off. `IC-Z02` the same icon checks at 400% zoom in a 320px viewport, with controls for an icon past the right edge and a pale last gallery icon, and the sizes story's text fits as at 320px. |
| `text-zoom.firefox.test.mjs` | `firefox` | `IC-Z03` every icon doubles with its text and stays unclipped and painted at 200% text-only zoom, with a control for an icon fixed at 16px. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openIcon` fixture. |
| `fixture.mjs` | The icon page server, its variants and consumer examples, the gallery's icon names and keywords, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `gallery.mjs` | The gallery's filter field, tiles, copy buttons and message holders, the copied messages shown, the icons shown and the icons a filter text should show. |
| `known-issues.mjs` | The icon's known issues. |
| `fit.mjs` | The story text fit check shared by the reflow and zoom tests, built on `expectBlockTextFits` from `#support/layout.mjs` with horizontal scroll containers allowed, and the icon size, viewport and clipping check shared by the zoom tests. |
| `paint.mjs` | The icon selector and `exampleIcons` locator, used by `fit.mjs` and the semantics, visual and zoom tests; the gallery tiles the hover, focus ring and copy status checks sample (`sampledTiles`); and the screenshot measure of each icon's ink, contrast and color, shared by the visual, zoom and Windows tests. |
| `speech.mjs` | The native speech parsers: an image's name and role, a browse walk past the sizes story's paragraphs and an icon-only control's name and role. The image's browse step and the control speech are the browse naming and control speech check of `createControlSpeech` in `#support/native/speech.mjs`, given the image role. |
| `zoom.mjs` | The zoom driver: `openZoomedIcon` and `expectActualZoom`. |

## Fixtures

`fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig files with each story's JSON between the `#before-icon` and `#after-icon` sentinels. Storybook serves the sprite beside the story as `./img/sprite.svg`, so the served page points that reference at the built sprite in `dist/img`, as a consumer points it at its own copy. Fixtures never repair product behavior.

- Variants: `default` renders the Icons story, a gallery of all 243 icons, each in a tile with its name, with a filter field and a copy button per tile. `sizes` renders the sizes story: two paragraphs with an inline icon at two font sizes and a table of the fixed sizes 3 to 9.
- Integrations, both consumer examples: every story icon sits beside text and is hidden. `standalone` shows icons that carry meaning, named with `role="img"` and `aria-label` (Phone, Email, the fixed-size Approved) or an SVG `title` (Address), as the tooltip test pattern and the banner name theirs. `controls` shows an unstyled button named by its `aria-label` and a link named by visually hidden text, each holding only a hidden icon, as the modal close button does.
- `/native-prerequisite` is a bare page without USWDS assets: a heading and a paragraph with an inline SVG circle named Probe circle. The `IC-N00` prerequisite reads it so a silent image on the standalone example can be attributed to the screen reader and browser or to USWDS.

## Notes

### Gallery controls

The filter field, the copy button in each tile and the live regions for the count and the copied message come from `usa-icon.twig`, the shipped Icons story, so they are tested as story markup like every other variant, never as harness or Storybook chrome. Their defects are registered as known issues. The copy checks read the copied message in the tile, not the clipboard: `copyHTML` shows the message whether or not the browser grants clipboard access. The controls example's button and link are consumer markup.

### Icon paint

An icon's ink comes from a sprite symbol, which has no DOM geometry, so `paint.mjs` measures it in screenshot pixels. The background is the most frequent color in a 3px band around the icon's box, measured outside the box because a filled symbol such as `check_circle` covers most of it. Ink is every pixel inside the box with at least 1.5:1 contrast with that background. An icon passes when it paints at least 20 ink pixels, its strongest ink reaches 3:1 and at least 10 ink pixels reach 3:1 themselves, so a few dark antialiased pixels at the edge of a pale symbol cannot pass. A 16px `arrow_forward`, the thinnest symbol the examples use, has about 36 such pixels. Decorative icons are exempt from the contrast requirement, but every icon is measured, since the same CSS paints both kinds. Icon boxes are read after a full-page capture: in the Linux container, Chromium first lays the sizes story's `code` out in WenQuanYi Zen Hei Mono, and the capture lays it out again in Liberation Mono, which moves the table's icon column 23px to the right.

### Forced colors

Forced colors do not change an SVG's `fill`: Chromium and Firefox keep the authored value. `usa-icon` fills with `currentColor`, so an icon takes whatever system color its text takes, `CanvasText`, `LinkText` or `ButtonText`. `IC-V02` and `IC-W01` therefore require each icon's strongest ink to equal its own computed text color, and the fixed-fill control shows that an icon filled with a color of its own keeps that color.

### Gallery sampling

The gallery story has 243 icons. The idle, forced-colors, text-only zoom and Windows checks measure every icon from one full-page capture, and the zoom fit checks measure every icon at every factor. Under browser zoom the gallery is some 13,500px tall at 200% and 39,700px at 400%, more than one Chromium capture holds (16,384 device pixels a side), so the zoom paint checks capture the page in 2,000px bands that overlap by 200px and measure each icon in the first band that holds it and its background band whole. The pale last gallery icon controls at 125% and 400% show the check reaches the last band and measures the right icon at 1.25 and 4 image pixels per px. The hovered icon paint, focus ring, hovered text and copy status checks sample the first, middle and last tile (`sampledTiles`), each scrolled into view: every tile has the same classes, the idle and zoom checks already measure every symbol, and hovering and capturing all 243 one at a time took 28 seconds in Chromium, past the 20 second test limit. The Tab order, target size, label in name, tile name, text contrast and text fit checks cover every tile.

### Text-only zoom

Firefox text-only zoom doubles the root font size, from 16px to 32px, so the fixed sizes, which are set in `rem`, double with the text as the inline icons do. `IC-Z03` requires every icon to be twice its unzoomed width and height while the viewport and device pixel ratio stay the same.

### Viewport clipping

USWDS sets `overflow-x: hidden` on `body`, which propagates to the viewport, so content past the right edge is cut off rather than scrollable, and `scrollWidth` alone reports scrolling a user cannot do. The text fit checks therefore require each line of text to lie inside the viewport, or inside an element that scrolls horizontally and lies inside the viewport, as a `usa-table-container--scrollable` wrapper does: a data table may need two dimensions, but only inside its own container. The sizes story's table (`usa-table usa-table--borderless width-full`) has no such wrapper. At 320px wide and at 400% browser zoom it is 346px wide, 354px in the Linux container's Chromium, so the Pixels header and every Pixels value run past the viewport, which shows only the first 12 to 18px of each 34 to 41px value, and cannot be scrolled into view. `IC-SIZES-TABLE-CLIPPED` switches off the sizes story's `IC-R01` test and its `IC-Z02` text test; its icons stay inside the viewport.

### Tile names

The gallery's copy buttons are 160px wide (`width-card`), and an icon name has no spaces, so a long one cannot wrap. Chromium on Linux hints each glyph to a whole-pixel advance, so `sentiment_very_dissatisfied` is 169px wide in its 162px tile there, 3.5px past each side, which fails the text fit check's 1px tolerance. Firefox and WebKit lay it out 163.8 to 163.9px wide, under 1px past each side, so the gallery's `IC-R01` test passes in them. `IC-LONG-TILE-NAME-OVERFLOW` switches that test off in `chromium` only. Chromium on macOS lays the name out like Firefox, so a local macOS run switches off a test that would pass there. The browser jobs run on Linux. With increased text spacing seven names run out of their tiles in every browser, eight in Chromium on Linux, and `IC-TILE-NAME-OVERFLOW` switches off the gallery's `IC-R02` test everywhere.

### Lanes not run

- Errors (E): nothing in the icon checks input, so it shows no errors.
- Copy (C): the stories' text is sample content, not wording USWDS ships.

### Behavior not registered as a known issue

Observed in `packages/usa-icon/src` and the styles it uses:

- The Icons story sets `axe: { skip: true }` in `usa-icon.stories.js`, so Storybook does not run axe on the gallery. `IC-A01` runs it and finds no violations.
- Each gallery tile is a `role="region"` named "<name> icon.", 243 regions on one page, which crowds a screen reader's landmark list. No criterion limits regions, so `IC-S05` requires only that each names its icon.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `IC-COPY-BUTTON-NAME-MISMATCH` | USWDS defect | every environment | `IC-P03` |
| `IC-FILTER-FIELD-DUPLICATE-CLASS` | USWDS defect | every environment | `IC-M01-template`, `IC-M01` |
| `IC-LONG-TILE-NAME-OVERFLOW` | USWDS defect | `chromium` | `IC-R01` |
| `IC-SIZES-HEADER-ROW-MISSING` | USWDS defect | every environment | `IC-M01-template`, `IC-M01` |
| `IC-SIZES-TABLE-CLIPPED` | USWDS defect | every environment | `IC-R01`, `IC-Z02` |
| `IC-TILE-NAME-OVERFLOW` | USWDS defect | every environment | `IC-R02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `IC-V02` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project icon/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Icons are not focusable, so `IC-N00`, `IC-N01` and `IC-N02` move the screen reader's own cursor from the before-control, through `readUntil` from `#support/native/cursor-walk.mjs`, at most 16 steps. `IC-N01` reads the sizes story until it reaches the table, requires both paragraphs read and no image role, and removes the paragraph text first. `IC-N02` reads the standalone example to the after-control and takes each image's speech from the step that speaks its name, joined to the step before it only when that step speaks the image role alone; a role is read only after the name is removed, so "graphic" or "image" can never come from another image's step. `IC-N03` Tabs from the before-control, through `tabToLabel` from `#support/native/tab-walk.mjs`, until DOM focus reaches each icon-only control, at most four Tabs, and requires its name, its own role, no unavailable state and no image role.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens one variant in a headed Chromium page, waits for the browser to follow the palette, runs the same icon paint check as `IC-V02` in pixels without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). An icon has nothing to operate, but the shipped Icons story has a filter field, a copy button in each tile and live regions, so keyboard, pointer, focus, label and status criteria are `component` rows checked on that gallery (see Gallery controls). Nothing in the icon checks input or shows media, so error and media criteria are `not-triggered`. Name, role, value (4.1.2) joins the gallery's controls to `IC-S03` and `IC-N03`, which check icon-only controls a consumer builds, since an icon is never a control itself. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS icons](https://designsystem.digital.gov/components/icon/), [SVG accessibility API mappings](https://www.w3.org/TR/svg-aam-1.0/).
