# usa-side-navigation accessibility tests

Vitest and Playwright tests against the real `usa-sidenav` Twig template and compiled USWDS assets. They cover the default, one-level, two-levels and three-levels stories and the three-levels story in a grid container: the rendered markup, the navigation landmark and nested lists, the current page, keyboard and mouse activation, touch, target size, focus rings, contrast and non-color current states, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the mobile layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "side-navigation/*"
```

This builds unchanged USWDS source, then runs every `side-navigation/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "side-navigation/chromium" -t SN-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-A01` axe reports no violations at 1280px and 320px in every story, with an empty-link control. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-C01` the landmark name and the link labels of every story are the reviewed wording. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SN-W01` current links stay bolder than the others and `SN-W02` keyboard focus stays visible on every link of the three-levels story, in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-K01` Tab reaches every link in order and then leaves. `SN-K02` Shift+Tab reaches every link in reverse order and then leaves. `SN-K03` Enter activates each focused link once and keeps focus. `SN-K04` focusing each link opens no window and changes no URL. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `SN-M01-template` raw Twig output for every story has valid structure and unique IDs, with a duplicate attribute control. `SN-M01` each served story and the grid-container integration validate, with controls for an item outside a list, a sublist placed directly in a list and an implicitly closed item. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-P01` links are at least 24px or spaced apart at 1280px and 320px. `SN-P02` a link activates only when the mouse is released on it. `SN-P03` accessible names contain the visible labels. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-O01` links are shown one per line in reading order at 1280px and 320px. `SN-O02` each nested level is indented further than its parent. Each check has a control. |
| `reflow-grid-container.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-R01-grid-container` every link of the three-levels story in a grid container stays inside the viewport at 320px. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-R01` long labels wrap inside the viewport at 320px. `SN-R02` text spacing keeps every link readable at 1280px and, with long labels, at 320px. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SN-Z01` links fit, levels stay indented and Tab reaches every link from 125% to 200% zoom. `SN-Z02` the same at 400% zoom, with long labels in the three-levels story and a control for a label that cannot wrap. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SN-N00` prerequisites on a plain HTML probe: a navigation list announces its landmark, a list of three items and a link, a nested list announces a list of three items, and an `aria-current` link announces its current state. `SN-N01` the screen reader cursor reaching the first link announces the navigation landmark, a list of three items and the link role. `SN-N02` the first child and grandchild links announce a list of three items. `SN-N03` the current link and the current grandchild link announce their current state. |
| `semantics.chromium.test.mjs` | `chromium` | `SN-S03` Chromium's accessibility tree gives each link's item its nesting level, with a control for a child list without its list role. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-S01` the navigation landmark holds each level as a list in its parent item, compared as an accessibility snapshot. `SN-S02` each link styled as current has `aria-current`. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `SN-N01` to `SN-N03` controls for the speech parsers in `speech.mjs`: the landmark name and role, the link role and current state apart from label words, attribution of a list announcement to the link it precedes and VoiceOver group interaction. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `SN-T02` a trusted touch activates the current link and a grandchild link only on release inside, and moving outside before release cancels. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `SN-T01` the links fit the device and a single-finger tap activates each link once. |
| `visual-grid-container.test.mjs` | `chromium`, `firefox`, `webkit` | In the three-levels story in a grid container at 320px, `SN-V01` keyboard focus paints a ring on every link and `SN-V06` forced colors keep a focus ring on every link. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `SN-V01` keyboard focus paints a ring on every link at 1280px and 320px. `SN-V02` focus rings have at least 3:1 contrast with their surroundings. `SN-V03` link text has at least 4.5:1 contrast idle and hovered. `SN-V04` current links are bolder than the others and the top-level current link shows a bar. `SN-V05` the current bar has at least 3:1 contrast. `SN-V06` forced colors keep a focus ring on every link. `SN-V07` forced colors keep current links bolder than the others. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openSideNavigation` fixture. |
| `fixture.mjs` | The side navigation page server, its variants, the grid-container integration and its page shell, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The side navigation's known issues. |
| `sidenav.mjs` | Each story's and integration's link labels, levels and current links, landmark names, the Tab walk over every link and per-link selectors. |
| `assertions.mjs` | The focus ring walk (the shared `expectFocusPaintedThroughLinks` over the side navigation's links) and the forced-colors current-link check shared by the visual and Windows tests. |
| `fit.mjs` | Link fit and level indent checks, and the long labels used by reflow and zoom (the shared `lengthenElementText`, given the side navigation's links). The fit check takes another suite's link selector. |
| `speech.mjs` | The native speech parsers for the landmark, link role, current state, list attribution and group interaction, built on the shared navigation link parsers, and the native tests' Tab and cursor walks to a link, `tabToLink` and `readToLink` from `#support/native/link-walk.mjs` given the navigation's links, labels and group check. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON between the `#before-side-navigation` and `#after-side-navigation` sentinels. The links' `javascript:void(0);` placeholder hrefs go nowhere, so a consumer script records each activation as the link's position in `window.sidenavClicks`, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default`, `one-level`, `two-levels` and `three-levels`. The stories name each landmark "Side navigation" followed by zero to three commas, so each example has its own name.
- Integrations: `grid-container`, a consumer example with the three-levels story in a USWDS grid container. The shared shell pads and caps `<main>`, which would keep the side navigation's negative margins off the viewport's edges, so this integration alone has its own page shell: a plain USWDS page with the sentinels.
- `/native-prerequisite` serves the bare probe for `SN-N00`: a "Reader probe" navigation landmark with a list of three links, the second with `aria-current="page"` and a nested list of three links.

## Notes

### Current state

The top-level current link is bold and has a 4px bar on its left. `nav-sublist` in `packages/uswds-core/src/styles/mixins/general/nav-list.scss` removes the bar from current links in sublists, which stay bold (700 against 400) and colored. `SN-V04` therefore requires the bar only on top-level current links and at least 300 more weight on every current link, which passes without color.

### Repeated labels

The stories repeat labels ("Parent link", "Child link", "Grandchild link"), so a text comparison cannot tell a reordered list from the original. Links are identified by their position among the side navigation's links, and `SN-O01` compares shown boxes rather than text.

### Grid container

Below the tablet breakpoint `packages/usa-sidenav/src/styles/_usa-sidenav.scss` gives `.grid-container .usa-sidenav` `-1rem` side margins, which only a grid container shows. `reflow-grid-container.test.mjs` and `visual-grid-container.test.mjs` check the three-levels story in one at 320px, where each link spans the full viewport (0 to 320px). With those margins removed, every focus ring paints on all four sides.

### Test story out of scope

The `test-sidenav-button.twig` story in `packages/usa-sidenav/src/test/test-patterns/` is a hand-written regression page for `usa-button` links and buttons, not output of the side navigation template, and the button suite owns their paint. No test opens it.

### No status or error checks

The side navigation announces no status and takes no input, so there are no live status (`L`) or error (`E`) checks.

### Native reader approach

`SN-N01` reads from the before-control with the screen reader cursor, as the list suite does, and enters a VoiceOver landmark or list group once when it stops on one. `SN-N02` Tabs to the link before a nested list, then moves the cursor into it, so no test walks every link. `SN-N03` Tabs to the current link and asserts DOM focus before its speech. The tests rename the stories' "Current page" link "Section overview", because "current page" is also the state both screen readers speak.

### Behavior not registered as a known issue

- In forced colors the current bar disappears. `add-bar` in `packages/uswds-core/src/styles/mixins/general/add-bar.scss` adds its forced-colors rule only for top and bottom bars, and `nav-list("sidenav")` draws a left bar, so Chromium and Firefox paint it `Canvas` (white on white). The current link stays bold (700 against 400), so `SN-V07` passes.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SN-CURRENT-STATE-MISSING` | USWDS defect | every environment | `SN-N03`, `SN-S02` |
| `SN-LINK-FOCUS-CLIPPED` | USWDS defect | `chromium`, `firefox`, `webkit` | `SN-V01`, `SN-V06` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SN-V06`, `SN-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project side-navigation/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the desktop layout shows. Safari reaches links through the driver's Option+Tab. `speech.mjs` removes every link label and the fixture text before reading a role or state, and gives no state when a capture names another link. The `SN-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the side navigation.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the three-levels story in a headed Chromium page, waits for the browser to follow the palette, runs its check and restores the original theme. One test compares the weight of the current links with the others, and one Tabs through every link at 1280px and at 320px checking its focus ring.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The side navigation shows no media, takes no input and has no sticky or overlaying parts, so media, error, input and focus-obscured criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. Link purpose is `shared`: the tests show each link's place in the nesting, and whether a site's labels describe its pages is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS side navigation](https://designsystem.digital.gov/components/side-navigation/), [USWDS side navigation accessibility tests](https://designsystem.digital.gov/components/side-navigation/accessibility-tests/).
