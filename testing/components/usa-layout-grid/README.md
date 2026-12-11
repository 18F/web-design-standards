# usa-layout-grid accessibility tests

Vitest and Playwright tests against the compiled USWDS layout grid classes, rendered in the upstream documentation page template and in consumer examples. They check that columns are shown in reading order at 320px, 800px and 1280px, that text fits at 320px, with text spacing and at browser zoom up to 400%, and that the page never scrolls horizontally. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "layout-grid/*"
```

This builds unchanged USWDS source, then runs every `layout-grid/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "layout-grid/chromium" -t LG-O01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `LG-O01` columns are shown top to bottom and left to right in DOM order at 320px, 800px and 1280px, with the documented number of columns per row, and an `order-first` control. `LG-O02` the documentation page exposes one sidenav and reads it where it is shown. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `LG-R01` column and documentation page text fits at 320px, with controls for unwrappable text and a row past the left edge. `LG-R02` rows with every documented gap fit at 320px, with controls for a row past the right edge and a scrollable page. `LG-R03` text spacing keeps column and documentation page text readable at 320px and 1280px, with a clipping control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `LG-Z01` column and documentation page text fits from 125% to 200% zoom. `LG-Z02` at 400% zoom columns stack in reading order and all text fits, with a control for unwrappable text. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openLayoutGrid` fixture. |
| `fixture.mjs` | The layout grid page server, its variants and integrations, and the CLI entry. |
| `fit.mjs` | The text fit assertion and the text selectors for each page. |
| `zoom.mjs` | The zoom driver: `openZoomedLayoutGrid` and `expectActualZoom`. |

## Fixtures

USWDS ships the layout grid as CSS classes only, with no Twig template or story of its own. `fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). There are no sentinels.

- Variants: `default` renders the actual upstream documentation page template, `packages/templates/usa-documentation/includes/_usa-docs-inner.twig`, with its default story arguments. It is the only shipped Twig that lays out a page with the grid and the `usa-layout-docs` sidenav. It renders the sidenav twice: CSS shows the first beside the main content from the desktop breakpoint and the second below it on smaller screens.
- Integrations: `grid` is a consumer example, not USWDS markup: a page a site might write with the documented classes. It has responsive columns (`tablet:grid-col-4`, `mobile-lg:grid-col-6 desktop:grid-col-3`), fixed `grid-col-4` and `grid-col-8`, `grid-col-auto` and `grid-col-fill`, fixed and responsive offsets, `grid-gap` and `grid-gap-lg` rows, and a nested grid. Columns that never stack hold short words, as a site's must. `gaps` is a consumer example with one row of two `grid-col-6` columns for every documented gap class.

## Notes

### Page shell

The shared fixture shell caps `<main>` at 40rem and wraps every example in its own `<main>`, so a page-level grid could never reach its desktop layout and the documentation template would nest landmarks. `fixture.mjs` therefore passes `#support/fixture-server.mjs` its own plain page as `shell`: the built `uswds.css` and `uswds.min.js` around the markup.

### What the fit check measures

The text fit check, `expectBlockTextFits` in `#support/layout.mjs`, differs from that module's `expectLabelsFit` in two deliberate ways. Text may extend above or below its own box, because headings with a tight line height paint glyphs past their line box; overlap with other text is checked directly, over the height its glyphs paint rather than the font's full ascent and descent, which large text without descenders on a tight line height carries into the next line's box. And USWDS sets `overflow-x: hidden` on `body` (`packages/uswds-elements/src/styles/_body.scss`), which propagates to the viewport: content past the right edge is clipped, not scrollable, so `scrollWidth` alone does not show user-visible scrolling. Clipped text fails the viewport check instead. Text belongs to the innermost block that holds it, so a list item with a nested list is measured by its own text. The `scrollContainers` option, which the typography and icon suites use for their tables, accepts text past the viewport inside an `overflow-x: auto` or `scroll` container while the container itself stays inside the viewport and unclipped and the text starts after the container's scroll origin. `grid-gap-5` and `grid-gap-6` pull a row 4px and 8px past the grid container's 1rem small-screen padding at 320px; only empty gutter is clipped, so they pass.

### Order utilities

The layout grid never sets `order` (`packages/usa-layout-grid/src/styles/_usa-layout-grid.scss`). The `order-*` classes come from the separate `uswds-utilities` package, and a site that uses them to move a column makes the visual order differ from the reading order. That is the site's responsibility; the `order-first` control shows the reading order check catches it. The only shipped layout that reordered content, the documentation sidenav, now does so only behind `$theme-sidenav-reorder: true`, which is off by default and prints a compile warning about its accessibility impact (`packages/usa-layout-docs/src/styles/_usa-layout-docs.scss`).

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The grid only positions boxes, so criteria about content, controls and media are `not-triggered`: what a site places inside the grid is the site's to check. A passing test establishes only its named example, never a whole criterion, and never that a site's content inside the grid conforms.
