# usa-typography accessibility tests

Vitest and Playwright tests against the real type setting, type spacing, line length and fonts Twig templates and compiled USWDS CSS, plus consumer examples of the display, intro and dark background classes. Typography has no JavaScript, so this is a static-content suite: the rendered markup, headings, nested lists and the table in the accessibility tree, reading order, text contrast and heading sizes, reflow and text spacing at 320px, browser zoom up to 400% and Firefox text-only zoom at 200%. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "typography/*"
```

This builds unchanged USWDS source, then runs every `typography/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "typography/chromium" -t TY-R01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TY-A01` axe reports no WCAG A or AA violations in every variant and consumer example, with a pale paragraph control. |
| `markup.unit.test.mjs` | `unit` | `TY-M01-template` raw Twig output of the five templates and the unused line length partial has valid structure and unique IDs, with controls for a duplicate attribute and a tt element inside a heading. `TY-M01` the served variant pages validate, with controls for a style element inside a div, a list item outside a list, an implicitly closed paragraph and a table cell closed out of order. `TY-M01-consumer` both consumer example pages validate. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TY-O01` the type spacing columns and sections, and each typeface's heading, description and specimen, are shown in reading order at 1280px, two columns to a row, and stacked at 320px, with an `order-first` control. The headings, paragraphs, lists and table of the type setting, headings and display examples stack in reading order, with a reversed section control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TY-R01` heading, paragraph, list and specimen text fits at 320px in every example, with controls for unwrappable text, a parent list item pulled past the left edge and a nested list pulled over its parent item's text. `TY-R02` the table's text is inside the viewport or a scroll container at 320px, with a passing scroll container control and controls for a too-wide table and a too-wide scroll container. `TY-R03` text spacing keeps text readable at 320px and 1280px in every example, the table included at 1280px, with controls for a clipped paragraph, a clipped caption, a cell shifted over its row header and a transparent row header. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TY-S01` each heading exposes its text as its name and its tag as its level, with a styled paragraph control. `TY-S02` nested lists sit inside the item they are indented under, with an indented paragraphs control. `TY-S03` the table is named by its caption with column and row headers, with a control for a table body without row headers. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TY-V01` every heading, paragraph, list item, table cell, link and span, the fonts specimen included, has at least 4.5:1 contrast, or 3:1 when large, with controls for a gray paragraph, a gray page heading that passes as large text, and light text on white. `TY-V02` heading text gets smaller with each heading level, with an oversized h4 control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TY-Z01` all text, the table included, fits from 125% to 200% zoom, with a clipping control. `TY-Z02` at 400% zoom text fits, the type spacing and fonts columns stack in reading order and the table's text is inside the viewport or a scroll container, with an unwrappable text control. |
| `text-zoom.firefox.test.mjs` | `firefox` | `TY-Z03` at 200% text-only zoom every element's text and every fixed line length limit doubles while the viewport stays the same, and all text, the table included, fits, with controls for a line length fixed in pixels and a paragraph clipped at its unzoomed height. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTypography` fixture. |
| `fit.mjs` | The text fit assertion, built on `expectBlockTextFits` from `#support/layout.mjs`, with the text block counts for each example and an option to include the table, and the table text assertion, which allows a scroll container. |
| `fixture.mjs` | The typography page server, its page shell, variants and integrations, the type spacing and fonts block selectors, the line length partial check and the CLI entry. |
| `known-issues.mjs` | The typography known issues. |
| `zoom.mjs` | The zoom driver: `openZoomedTypography` and `expectActualZoom`. |

## Fixtures

USWDS ships typography as CSS classes, four example templates and a line length partial, none with a story of its own; the fonts package's template is the Design Tokens/Fonts story. `fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). Each example sits in `<main><div id="typography-example">`. There are no sentinels, since nothing in the examples takes focus.

- Variants render the actual upstream Twig files, never repaired. `default` is `packages/usa-type-setting/src/usa-type-setting.twig`, the template the Components/Prose story includes: headings h1 to h5, intro and body text, nested unordered and ordered lists and a bordered table. `headings` is `usa-type-setting--headings.twig`, the same example without the line length preview and the two preview labels. `line-length` is `packages/usa-type-line-length/src/usa-type-line-length.twig`, one paragraph limited to 68ex. `spacing` is `packages/usa-type-spacing/src/usa-type-spacing.twig`, grid rows of one or two columns of headings and text, one of them light gray, followed by a light gray block with a list, a dark section and a plain section. `fonts` is `packages/usa-fonts/src/usa-fonts.twig` rendered with `usa-fonts.json`, the Design Tokens/Fonts story's arguments: for Source Sans Pro and Merriweather, an h4 naming the typeface and its font family class, a description column and a specimen column with a 140px or 120px Aa above the alphabet and digits.
- The type setting package also ships `usa-type-setting--line-length.twig`, which no template includes. It is byte-identical to the line length template, so the fixture server refuses to start once the two differ, and `TY-M01-template` validates it on its own.
- Integrations are consumer examples, not USWDS markup. `display` is a landing page heading and introduction a site might write with the documented `usa-display`, `usa-intro`, `usa-content`, `usa-paragraph` and `usa-list` classes, which no shipped template combines. `dark-background` is a `usa-dark-background` container with paragraph text, a link and a span, the elements its styles color; upstream shows the class only in the link template.

## Notes

### Page shell

The shared fixture shell caps `<main>` at 40rem and adds its own h1, so the full-width type spacing grid could never reach its desktop layout and every heading outline would gain a heading the templates do not have. `fixture.mjs` therefore passes `#support/fixture-server.mjs` its own plain page as `shell`: the built `uswds.css` and `uswds.min.js` around the markup. The markup sits in a div rather than straight in `<main>`, because html-validate gives `<main>` no content model and would accept there an element a div does not permit, such as the templates' style element.

### Reused fit check

`fit.mjs` runs `expectBlockTextFits` from `#support/layout.mjs` with its `noun` option, so text may extend above or below its own box but not overlap other text, and text clipped by the body's `overflow-x: hidden` fails the viewport check. The layout grid README explains both choices. Text belongs to the innermost block that holds it, so a list item that holds a nested list is measured by its own text, against the viewport and against the nested items. Overlap compares the height the glyphs paint: the fonts specimen's 140px Aa sits on a 147px line, so its text box reaches about 15px into the alphabet line below while the letters stand clear of it.

### Table text

USWDS sets `overflow-x: hidden` on `body` (`packages/uswds-elements/src/styles/_body.scss`), which propagates to the viewport, so table text past the right edge is cut off and no scrolling reaches it. `expectTableTextReachable` therefore runs the fit check on the caption, headers and cells with its `scrollContainers` option: their text must be painted, unclipped and clear of other text, and inside the viewport or inside a horizontal scroll container that is itself inside the viewport. The positive control wraps the table in the documented `usa-table-container--scrollable`, which a site can do; the templates do not, which is `TY-TABLE-CLIPPED`. At 1280px, at 200% zoom and at 200% text-only zoom the table fits, so `TY-R03`, `TY-Z01` and `TY-Z03` check its text with the rest of the example.

### Text-only zoom

`TY-Z03` launches Firefox with `ui.textScaleFactor: 200` and `browser.display.os-zoom-behavior: 2`, which enlarge text while the viewport and device pixel ratio stay the same, unlike browser zoom. It compares each element's font size and each maximum width that computes to pixels with an unzoomed Firefox. Percentage maximum widths, such as the grid column's `max-width: 100%`, are not line length limits and do not follow the text, so they are left out.

### Links

The only link is in the `dark-background` consumer example, where `TY-V01` measures its idle color on the dark background. Its focus, hover and visited states, keyboard operation and target size are the link suite's to check.

### No screen reader or Windows high contrast tests

The templates are plain HTML headings, paragraphs, lists and a table styled by CSS, with no ARIA, states or controls whose announcement or forced-colors rendering USWDS decides, so the suite has no native or Windows tests.

### Prose and fonts

The Components/Prose story renders only `usa-type-setting.twig`. That template lives in this component, so its defects are registered here as `TY-` known issues. No component owns the fonts package, whose Design Tokens/Fonts story shows the typefaces typography sets, so this suite tests its template and registers its defects as `TY-` known issues too.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `TY-STYLE-ELEMENT-IN-BODY` | USWDS defect | every environment | `TY-M01` |
| `TY-FONT-HEADING-TT-ELEMENT` | USWDS defect | every environment | `TY-M01-template`, `TY-M01` |
| `TY-TABLE-CLIPPED` | USWDS defect | every environment | `TY-R02`, `TY-Z02` |

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The templates have nothing to focus or operate, so keyboard, pointer and form criteria are `not-triggered`, and the dark background consumer example's link is left to the link suite. Headings and Labels is `shared`: the tests show headings and the caption are named by their text, and whether the wording describes its section is left to each site. Heading level order is not part of it: the type setting example's two h3 preview labels come before its h1, which `TY-S01` records as rendered, and a skipped or out-of-order level is not by itself a failure. A passing test establishes only its named example, never a whole criterion, and never that a site's text styled with these classes conforms. Sources: [USWDS typography](https://designsystem.digital.gov/components/typography/), [HTML style element](https://html.spec.whatwg.org/multipage/semantics.html#the-style-element), [HTML obsolete features](https://html.spec.whatwg.org/multipage/obsolete.html#non-conforming-features).
