# usa-table accessibility tests

Vitest and Playwright tests against the real `usa-table` Twig templates and compiled USWDS assets. They cover the default, borderless, striped, sticky header, sortable, scrollable and stacked stories and four consumer examples: the rendered markup, captions and header associations, sort buttons and their states and announcements, keyboard and mouse sorting, touch, target size, focus rings, text and icon contrast, the sort icon shape as the state cue, forced colors and Windows high contrast, scrolling inside a container, the stacked layout and text spacing at 320px, focus below a sticky header, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the stacked layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "table/*"
```

This builds unchanged USWDS source, then runs every `table/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "table/chromium" -t TB-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-A01` axe reports no violations in every story and consumer example, the stacked examples at 320px, and after the keyboard sorts a column. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `TB-W01` in the installed light and dark palettes, the sortable story's sort icons keep 3:1 contrast and their shapes, and keyboard focus paints a ring on the first scroll container and sort button. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-K01` Enter and `TB-K02` Space sort a column ascending then descending and keep focus. `TB-K03` Tab visits each scroll container and sort button in order and leaves. `TB-K04` Shift+Tab visits them in reverse. `TB-K05` arrow keys scroll the focused container to its last column and back. `TB-K06` focus alone sorts nothing and opens no window. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `TB-M01-template` raw Twig output for every story has valid structure and unique IDs. `TB-M01` each served story and example validates. `TB-M02` each table has a caption and every body cell a scoped column header and a row header, and each stacked cell's `data-label` matches its column. `TB-M03` each sortable table is followed by a polite announcement region. Each check has controls. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-P01` a sort button sorts only when the mouse is released on it. `TB-P02` each sort button is at least 24px or spaced apart. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-O01` the caption, column headers and rows read in order without CSS, and in sorted order after a sort. `TB-O02` stacked cells are shown in the order they are read at 320px. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-R01` stacked cells and their labels fit in one column at 320px. `TB-R02` text spacing keeps the caption, headers and cells readable, header text clear of the sort buttons and sorting usable, and stacked cells readable at 320px. `TB-R03` each scrollable table scrolls inside its container and the page does not at 320px. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TB-Z01` the default story fits, and the sortable tables scroll in their containers and Enter sorts, from 125% to 200% zoom. `TB-Z02` the stacked examples fit in one column and the sortable tables scroll and sort at 400% zoom, with a control for a cell that cannot wrap. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `TB-N01` Tab to a sort button announces its column and a button role. `TB-N02` Enter and Space on a sort button announce the table, column and new order. `TB-N03` the screen reader cursor reads the default table's caption with a table role and a data cell with its column header. |
| `semantics.chromium.test.mjs` | `chromium` | `TB-S08` Chromium's accessibility tree exposes each stacked cell's generated column label before its value, with a control for a label hidden from the tree. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-S01` each table is named by its caption. `TB-S02` each data cell has a column and a row header. `TB-S03` each sort button is named with its column and the order it applies. `TB-S04` each click sorts the rows and moves `aria-sort` to its column. `TB-S05` each sortable header's name starts with its visible text. `TB-S06` each focusable scroll container has a role and a name. `TB-S07` each stacked cell's name starts with its column label. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `TB-N01` to `TB-N03` controls for the speech parsers in `speech.mjs`: the sort button's column and role apart from other columns, the live region announcement apart from the button's new name, the table role apart from fixture text, and a cell read with its column header. |
| `status.chromium.test.mjs` | `chromium` | `TB-L02` Chromium's accessibility tree exposes each sort announcement in a polite live region. Each check has controls. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-L01` a click or Enter on a sort button announces the table, column and new order, and the initially sorted column announces the reversed order, with a control for a region without `aria-live`. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `TB-T02` a trusted touch sorts nothing until it is released on the sort button, and moving outside before release cancels. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `TB-T01` a single-finger tap sorts only its own column. |
| `visual.chromium.test.mjs` | `chromium` | `TB-V06-dark` with a dark forced palette, sort icons and focus rings keep 3:1 contrast and the icons keep their shapes. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TB-V01` keyboard focus paints a ring on each scroll container and sort button. `TB-V02` captions, headers, cells and stacked column labels have at least 4.5:1 contrast, in every sort state. `TB-V03` sort icons have at least 3:1 contrast in every sort state. `TB-V04` scroll container and sort button focus rings have at least 3:1 contrast. `TB-V05` the icon shape shows the sorted column and order without color. `TB-V06` forced colors keep sort icons and focus rings visible. `TB-V07` Tab and Shift+Tab keep each focused row link visible below a sticky header. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTable` fixture. |
| `fixture.mjs` | The table page server, its variants and consumer examples, the raw Twig markup and the CLI entry. |
| `known-issues.mjs` | The table's known issues. |
| `assertions.mjs` | Table and scroll container locators, the sortable story's captions, columns, Tab stops and sorted row orders, the sort state and focus checks and the announcement region readers. |
| `paint.mjs` | Sort icon and focus ring paint, and the forced-colors check shared by the visual and Windows tests. |
| `fit.mjs` | Table, stacked table and sortable header fit checks, and scrolling inside a container. |
| `speech.mjs` | The native speech parsers for the sort button, the sort announcement, the table role and a cell read with its column header. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig files with each story's JSON files, merged in the order the story merges them, between the `#before-table` and `#after-table` sentinels, which give Tab a known start and end. Fixtures never repair product behavior.

- Variants: `default`, `borderless`, `striped`, `sticky-header`, `sortable`, `scrollable`, `scrollable-striped`, `scrollable-compact`, `scrollable-compact-striped`, `stacked`, `stacked-borderless`, `stacked-header` and `stacked-header-borderless`. The sortable story holds three tables, each in a focusable scroll container: the states table and two tables of text, months with sort values, signed decimals and ordinals.
- Integrations, all consumer examples: `stacked-page` and `stacked-header-page` place the stacked stories' tables in the page without the stories' 20rem `width-mobile` demo box, so they restack below the mobile-lg breakpoint as on a real page. `sortable-sticky` renders the sortable Twig with its `sticky_header` parameter and no scroll container, which would disable the sticky header. `sticky-links` is the sticky header story with a link in every row header, so Tab has content below the sticky row.

## Notes

### Viewport clipping

USWDS sets `overflow-x: hidden` on `body`, so content past the right edge is clipped rather than scrollable. The fit checks therefore require every cell, label and their text to lie inside the viewport and unclipped, not only `scrollWidth <= clientWidth`.

### Sortable columns

`TB-K01`, `TB-K02` and `TB-S04` sort the sortable story's second table, whose Month column sorts by `data-sort-value` rather than its text, Percent and Count numerically with negative values, and Rank (Cardinal) by sort values mixed with one cell's own text. The expected row orders are listed in `assertions.mjs`, so a sort that falls back to text order fails.

### Dark forced colors

`TB-V06` runs Chromium's and Firefox's light forced palette. Chromium also emulates a dark forced palette when the page prefers a dark color scheme, and `TB-V06-dark` first requires `Canvas` to resolve to black; Firefox keeps its light palette, so the dark check runs in Chromium only. `TB-W01` in the installed dark palette is the real evidence.

### Sticky header viewport

`TB-V07` runs at the shared `stickyViewport`, 390 by 650, where the table is taller than the viewport and each Tab must scroll a row link into view. At 1280px the whole table fits and nothing scrolls under the header.

### Lanes not run

- Copy (C): the table stories' captions and cells are sample content, not wording USWDS ships, so there is no reviewed copy check. The sort button names and announcements that `index.js` writes are checked by `TB-S03`, `TB-L01` and `TB-N02`.
- Errors (E): the table takes no input and shows no error, so the error criteria are `not-triggered`.

### Behavior not registered as a known issue

Observed in `packages/usa-table/src` and the styles it uses:

- The stacked stories wrap the table in `.width-mobile` (`packages/usa-table/src/styles/_usa-table.scss`), a 20rem box. At 320px it spans 16 to 336px, `document.documentElement.scrollWidth` is 336 and `body` clips the last 16px, in `chromium`, `firefox` and `webkit`. The box is a demo wrapper, so the stacked checks at 320px use the `stacked-page` and `stacked-header-page` examples.
- `table-stacked-styles` in `packages/uswds-core/src/styles/mixins/general/table.scss` sets `thead` to `display: none`, so the stacked tables expose no column headers. Each cell's generated `data-label` text names its column instead, which `TB-S07` and `TB-S08` check.
- `updateSortLabel` in `packages/usa-table/src/index.js` names each sortable header "<column>, sortable column, currently sorted ascending", "descending" or "unsorted", and titles its button "Click to sort by <column> in <order> order.". Both names start with the visible text, which `TB-S03` and `TB-S05` check.
- The scrollable and sortable captions are inside the scrolled table, so they span its full width (16 to 1174.9px in `chromium`, 16 to 1176px in `firefox` and `webkit`) and scroll out of view with it: at the last column (`scrollLeft` 551 in `chromium`, 552 in `firefox` and `webkit`, `clientWidth` 608) the caption's start is hidden.
- In `chromium`, Tab to the states table's "Percent of voters in favor of ratification" sort button leaves the button at 622 to 654px while its `.usa-table-container--scrollable` ends at 624px, so the button is shown 2px wide until the container is scrolled; `firefox` scrolls it into view at 308 to 340px. The ring is clipped by the table's own container, not covered by other content.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `TB-SCROLL-CONTAINER-NAME-MISSING` | USWDS defect | every environment | `TB-S06` |
| `TB-SORT-BUTTON-FOCUS-CONTRAST` | USWDS defect | every environment | `TB-V04` |
| `TB-SORT-ICON-CONTRAST-FORCED-COLORS` | USWDS defect | every environment | `TB-V06-dark`, `TB-W01` |
| `TB-STICKY-HEADER-FOCUS-OBSCURED` | USWDS defect | every environment | `TB-V07` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `TB-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project table/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the desktop layout shows. `TB-N01` and `TB-N02` Tab from the before-control past the first scroll container and assert DOM focus on each stop. NVDA browse mode and VoiceOver both turn Enter and Space on a button into a trusted click, so `TB-N02` requires exactly one trusted click on that button and reads the live region announcement from the key's own capture. Tables are not focusable, so `TB-N03` moves the screen reader cursor from the before-control through `readUntil` from `#support/native/cursor-walk.mjs`, entering a VoiceOver table group once, until a step reads the first data cell or 12 steps pass. `speech.mjs` removes every column name and the fixture text before reading a role, so a column called "Name" or the heading "Table test" cannot supply one.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the sortable story in a headed Chromium page, waits for the browser to follow the palette, runs the same sort icon and focus ring checks as `TB-V06` in pixels without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The table shows no media, takes no input and opens no content on hover, so media, error, input and hover criteria are `not-triggered`. Focus not obscured (2.4.11) is `consumer-example`: the sticky header story has nothing focusable below its header, so `TB-V07` needs the `sticky-links` example to put links in the rows. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS table](https://designsystem.digital.gov/components/table/), [USWDS table accessibility tests](https://designsystem.digital.gov/components/table/accessibility-tests/), [W3C sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/).
