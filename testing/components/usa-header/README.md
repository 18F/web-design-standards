# usa-header accessibility tests

Vitest and Playwright tests against the real `usa-header` Twig templates and compiled USWDS assets. They cover the default, megamenu, extended and extended megamenu stories: the rendered markup, landmarks, names and expanded states, keyboard control of the desktop submenus and the mobile menu panel, mouse and touch activation, target size, focus rings, contrast and non-color states, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px, the mobile menu at 800px and reflow at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "header/*"
```

This builds unchanged USWDS source, then runs every `header/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "header/chromium" -t HD-K08
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-A01` axe reports no violations on the desktop header, closed and with each submenu open. `HD-A01-mobile` axe reports no violations in the open mobile menu panel, with the close button checked on its own. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-C01` the navigation landmark name, submenu button labels, the menu and close buttons and the search label describe their purpose. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-K01` Enter and Space open and close each submenu and Tab reaches every link. `HD-K02` Escape closes a submenu and returns focus to its button. `HD-K03` Tab and Shift+Tab leave the header with a submenu open. `HD-K04` Tab order follows the layout. `HD-K05` only one submenu stays open and clicking outside closes it. `HD-K06` focusing a control opens nothing. `HD-K07` typing in search does not submit and the Search button does. |
| `keyboard-mobile.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-K08` Enter and Space on the menu button open the panel on its close button. `HD-K09` Escape and `HD-K10` the close button close the panel and return focus to the menu button. `HD-K11` Tab and Shift+Tab wrap inside the open panel. `HD-K12` submenus in the panel expand in place. `HD-K13` widening the window closes the open panel. `HD-K14` narrowing the window keeps each submenu's expanded state accurate. |
| `markup.unit.test.mjs` | `unit` | `HD-M01-template` raw Twig output for every story has valid structure and unique IDs, with duplicate attribute and doubled header controls. `HD-M01` each served story validates, with duplicate ID, missing closing tag and nesting controls. |
| `screen-reader-prerequisite.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-N00` prerequisite: the wide build shows the menu button and panel in the NVDA viewport and the VoiceOver window. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `HD-N01` a submenu button announces its name, role and collapsed state, and Space announces expanded, then collapsed. `HD-N02` Space on the menu button opens the panel on its Close button and Close returns to the menu button, with the opening announcement checked on its own. `HD-N03` the menu button announces that its panel is collapsed. |
| `speech.unit.test.mjs` | `unit` | `HD-N01` to `HD-N03` controls for the speech parsers in `speech.mjs`: the expanded and collapsed state of the focused control, a state spoken with a different control, and whole-word name matching. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-O01` reading order matches the visual order. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-P01` moving off a submenu, Search, menu or close button before release cancels it. `HD-P02` desktop and panel targets are at least 24px or spaced apart, with a control for a packed 12px item. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-R01` text spacing keeps every label readable, with a clipped-link control. `HD-R02` the header fits at 320px, with controls for a clipped panel link and a link past the right edge. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-S01` banner and named navigation landmarks with list menus. `HD-S02` each submenu button's expanded state matches its submenu. `HD-S03` the current section is exposed with `aria-current`. `HD-S04` the search icon names its button and menu icons stay decorative. `HD-S05` the close button is named Close. `HD-S06` accessible names contain the visible text. `HD-S07` link purpose comes from link text and its submenu button. `HD-S08` the page behind the open panel is hidden from assistive technology. `HD-S09` the menu button exposes whether the panel is open. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `HD-T02` single taps open the menu, toggle each submenu and close the menu. `HD-T03` the open panel fits the device in portrait and landscape. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `HD-T01` trusted touch opens the menu only on release, and moving off the menu or a submenu button before release cancels it. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-V01` keyboard focus paints a ring on every control on desktop and in the panel, including after Tab leaves an open submenu. `HD-V02` focus rings have at least 3:1 contrast with their surroundings. `HD-V03` header text has at least 4.5:1 contrast in every state. `HD-V04` current and open states do not rely on color alone. `HD-V05` header graphics have at least 3:1 contrast. `HD-V06` forced colors keep focus rings, the current bar, icons and menu text visible. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `HD-V07` an open submenu never covers the focused control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `HD-W00` prerequisite: the installed palette is active and the browser follows it. `HD-W01` the current bar, submenu icons, menu text and close icon stay visible. `HD-W02` keyboard focus stays visible on header links, submenus and the open panel, including a stacked secondary link. Each runs in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `HD-Z01` labels fit and submenus work by keyboard at 125% zoom, and the panel fits and Escape closes it at 200% zoom, with a tight-label control. `HD-Z02` the panel fits at 400% zoom with every control reachable by Tab. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openHeader` fixture. |
| `fixture.mjs` | The header page server, its variants, the raw Twig markup and the CLI entry. |
| `known-issues.mjs` | The header's known issues. |
| `header.mjs` | Variant layouts, the 800px mobile viewport, header locators and selectors, and Tab and visible label helpers. |
| `assertions.mjs` | Mobile menu and submenu openers, the desktop and panel focus walks, and the expanded-state, focus paint and forced-colors assertions shared by `visual.test.mjs` and the Windows tests. |
| `paint.mjs` | The CSS that hides the current bar, submenu icons and close icon for the graphic contrast checks. |
| `fit.mjs` | Label-fit checks for the desktop header and the open panel. |
| `speech.mjs` | The native speech parser for expanded and collapsed state. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |
| `wide.scss` | Unchanged USWDS Sass with `$theme-header-min-width` raised to `widescreen`, served as `wide.css`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream default and extended Twig files with each story's JSON, spread over the story file's search and site-title defaults. The header sits directly in `<body>` before `<main>`, as the USWDS guidance shows, between the `#before-header` and `#after-header` sentinels. Fixtures never repair product behavior.

- Variants: `default`, `megamenu`, `extended` and `extended-megamenu`.
- Integrations: none.
- `breakpoint=wide` serves `wide.css` instead of the stock build. The compile takes seconds, longer than a page load may, so it runs when the fixture server starts, and only in files that open this page: `startFixtureServer({ wideBreakpoint: true })`.

## Notes

### Wide build for native readers

Native reader windows are desktop-sized (NVDA's Chromium viewport is 1280 by 800, VoiceOver's Safari window 1280 by 900), so the native menu-button tests use the wide build to reach the mobile menu. `HD-N00` proves that build shows the panel at both sizes.

### Viewport clipping

USWDS sets `overflow-x: hidden` on `<body>`, which the browser applies to the viewport, so content past the right edge is clipped rather than scrollable and a `scrollWidth` comparison alone can miss it. The reflow, zoom and touch checks therefore also require every label box and text run to stay inside the viewport's width (the shared `expectInsideViewport` in `#support/layout.mjs`, with its own `HD-R02` control).

### Tagged and untagged siblings

A test tagged with a known issue checks only the elements its defect affects. An untagged sibling with the same check ID covers the rest, so a skip never hides evidence for unaffected controls.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `HD-CLOSE-NAME-MISSING` | USWDS defect | every environment | `HD-A01-mobile`, `HD-S05` |
| `HD-CLOSE-FOCUS-CLIPPED` | USWDS defect | every environment | `HD-V01`, `HD-V06` |
| `HD-CURRENT-FOCUS-OBSCURED` | USWDS defect | every environment | `HD-V01`, `HD-V06` |
| `HD-CURRENT-STATE-MISSING` | USWDS defect | every environment | `HD-S03` |
| `HD-MENU-STATE-MISSING` | USWDS defect | every environment | `HD-N03`, `HD-S09` |
| `HD-LAST-NAV-FOCUS-OBSCURED` | USWDS defect | every environment | `HD-V01`, `HD-V06` |
| `HD-SECONDARY-FOCUS-OBSCURED-FORCED-COLORS` | USWDS defect | `chromium`, `firefox`, `windows-contrast` | `HD-V06`, `HD-W02` |
| `HD-SUBMENU-FOCUS-OBSCURED` | USWDS defect | every environment | `HD-V01` |
| `HD-VOICEOVER-MENU-SILENT` | Platform limitation | `macos-voiceover` | `HD-N02` |
| `SR-SEARCH-FIELD-FOCUS-OBSCURED` | USWDS defect | every environment | `HD-V01`, `HD-V06` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `HD-V06` |

`SR-SEARCH-FIELD-FOCUS-OBSCURED` is registered by the search suite: its cause is in `_usa-search.scss`, which the header's search form shares.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project header/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Both browsers Tab to the site title first (Safari through the driver's Option+Tab), and the tests press Tab until the target has focus, through `tabToSelector` from `#support/native/tab-walk.mjs`. Every state announcement is checked against the DOM state of the same focused control, and `speech.mjs` rejects a state spoken with a different control's name. The native tests cover the default story only. Each `HD-N01` test asserts one submenu toggle: the collapse test opens the submenu as setup and keeps that speech only as failure context.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each palette is applied once per `describe`, and its tests share one headed Chromium page, so a run makes two palette round trips. The `beforeAll` hook waits up to 15 seconds for the browser to follow the palette and throws if it does not, because `expect.poll` only works inside a test. The `HD-W00` prerequisite then asserts that forced colors is active, the browser's `Canvas` and `CanvasText` match the installed colors, and the palette has the expected polarity and contrast.

The tests cover the default and extended megamenu stories: graphics that must stay visible, desktop focus on the site title, secondary links, Search button and submenu links, and focus in the open panel. A separate test checks the stacked secondary link in the extended story's panel. The page emulates reduced motion, as the browser projects do, so no screenshot catches the panel mid slide-in. Primary items, the search field and the close button are covered by the emulated `HD-V06` tests and their known issues.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The header shows no media and its only input is a site search with no validation, so media, error and authentication criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. A passing test establishes only its named example, never a whole criterion. Sources: [W3C disclosure navigation example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/), [USWDS header accessibility tests](https://designsystem.digital.gov/components/header/accessibility-tests/).
