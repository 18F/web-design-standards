# usa-breadcrumb accessibility tests

Vitest and Playwright tests against the real `usa-breadcrumb` Twig template and compiled USWDS assets. They cover the default and truncate stories and the RDFa metadata template USWDS ships beside them: the rendered markup, the navigation landmark and ordered list, the current page, keyboard and mouse activation, touch, target size, focus rings, contrast and non-color links, the separators and the back arrow, forced colors and Windows high contrast, reflow and text spacing at 480px and 320px, right-to-left pages, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px, the narrowest full trail at 480px and the collapsed trail at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "breadcrumb/*"
```

This builds unchanged USWDS source, then runs every `breadcrumb/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "breadcrumb/chromium" -t BC-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-A01` axe reports no violations at 1280px and 320px in every example, with an empty-link control. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-C01` the landmark name, the link labels and the current page of every example are the reviewed wording. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `BC-W00` prerequisite: the installed palette is active and the browser follows it. `BC-W01` keyboard focus stays visible on every link at 1280px and on the parent link at 320px. `BC-W02` the separators and the back arrow stay visible. Each runs in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-K01` Tab reaches every link in order and then leaves. `BC-K02` Shift+Tab reaches every link in reverse order and then leaves. `BC-K03` Enter activates each focused link once. `BC-K04` focusing each link leaves the page context unchanged. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `BC-M01-template` raw Twig output for every example has valid structure and unique IDs, with a duplicate attribute control. `BC-M01` each served example validates, with controls for an item outside a list, an implicitly closed item and a named meta element in an item. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-P01` links are at least 24px or spaced apart at 1280px, 480px and 320px; at 480px the truncate story measures the two links its list shows whole. `BC-P02` a link activates only when the mouse is released on it. `BC-P03` accessible names contain the visible labels. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-O01` crumbs are shown in reading order at 1280px and 480px. `BC-O02` the trail is read from Home to the current page at 1280px and 320px. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-R01` the trail collapses to the parent link at 320px, and Tab never scrolls the page horizontally. `BC-R01-rtl` the same on a right-to-left page. `BC-R02` long labels wrap inside the viewport at 480px and 320px. `BC-R03` text spacing keeps every crumb readable at 1280px, 480px and 320px. Each check has a control: `BC-R01-rtl` and `BC-R03` have positive controls that pass their repairs. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `BC-Z01` every crumb fits and Tab reaches every link from 125% to 200% zoom, with a control for a trail that cannot wrap and a positive control for a truncate list that wraps. `BC-Z02` the parent link fits and Tab reaches it at 400% zoom, with a positive control for a collapsed trail that leaves the hidden crumbs out of the Tab order. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `BC-N00` prerequisites on a plain HTML probe: a navigation list announces its landmark, a list of four items and a link, and an item with `aria-current` announces its name and current state. `BC-N01` the screen reader cursor reaching Home announces the navigation landmark, a list of four items and its link role. `BC-N02` the current page announces its name and current state. |
| `semantics.chromium.test.mjs` | `chromium` | `BC-S03` the separators and the back arrow add no text to Chromium's accessibility tree at 1280px and 320px, with a control for a separator drawn as a text character. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-S01` the navigation landmark holds the trail as an ordered list at 1280px and 320px, compared as an accessibility snapshot. `BC-S02` only the current page item is exposed with `aria-current`. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `BC-N01` and `BC-N02` controls for the speech parsers in `speech.mjs`: the landmark name and role, a list of four items, the link role and current state apart from label words, attribution of a list announcement to the link it precedes, NVDA lines that read several crumbs or end inside the current page name, and VoiceOver group interaction. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `BC-T02` a trusted touch activates the parent link only on release on it, and moving off before release cancels. Each case has a control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `BC-T01` a single-finger tap activates the parent link once in portrait and each link once in landscape, with a control for a link that activates on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `BC-V01` keyboard focus paints a ring on every link at 1280px. `BC-V01-mobile` keyboard focus paints a visible ring wherever Tab lands at 320px. `BC-V02` focus rings have at least 3:1 contrast at 1280px and 320px. `BC-V03` link text, idle and hovered, and the current page have at least 4.5:1 contrast. `BC-V03-visited` visited link text, idle and hovered, has at least 4.5:1 contrast. `BC-V04` links are underlined and the current page is not. `BC-V05` the separators and the back arrow have at least 3:1 contrast. `BC-V06` forced colors keep a focus ring on every link at 1280px and on the parent link at 320px. `BC-V07` forced colors keep the separators and the back arrow visible. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `assertions.mjs` | The focus ring walks at 1280px and 320px and the icon contrast check shared by the visual and Windows tests. |
| `breadcrumb.mjs` | Each example's link labels, current page and landmark name, the selectors for the links, items, parent link and current page, the 1280px and 480px viewports, the Tab walks (the walk over every link is `expectTabThroughLinks` from `#support/focus.mjs`) and the CSS that hides one icon. |
| `browser.mjs` | The browser test with its `openBreadcrumb` fixture. |
| `fit.mjs` | The full and collapsed trail fit checks, the long labels used by reflow and the wrapping repair for the truncate list. |
| `fixture.mjs` | The breadcrumb page server, its variants, the metadata integration, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The breadcrumb's known issues. |
| `speech.mjs` | The native speech parsers for the landmark, the list of four items, the link role, the current state and label attribution, built on the shared navigation link and list announcement parsers. It splits an NVDA line into crumbs and joins a current page name that runs onto the next line. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per example, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON, or the metadata template, between the `#before-breadcrumb` and `#after-breadcrumb` sentinels, which read "Before breadcrumbs" and "After breadcrumbs". The stories leave every href empty and the metadata template uses `javascript:void(0);`, so a consumer script records each activation as the link's position in `window.breadcrumbClicks` and cancels the navigation, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default` and `truncate`. The stories share one trail of three links and a current page, and name each landmark "Breadcrumbs" followed by two or three commas, so each example has its own name.
- Integrations: `metadata`, the RDFa example in `packages/usa-breadcrumb/src/metadata/`, which adds schema.org breadcrumb attributes and a `<meta property="position">` element to each item. It names its landmark "Breadcrumbs" and has a shorter current page.
- `/native-prerequisite` serves the bare probe for `BC-N00`: a "Reader probe" navigation landmark with an ordered list of three links and a last item, "Probe destination", with `aria-current="page"`.

## Notes

### Collapsed trail

Below 480px wide `packages/usa-breadcrumb/src/styles/_usa-breadcrumb.scss` hides every item with the `sr-only` mixin and shows only the parent link, `:nth-last-child(2)`, with a back arrow. 480px is therefore the narrowest width that shows the whole trail: checks that need every crumb run at 1280px and 480px, and checks of the collapsed trail at 320px. The hidden crumbs stay in the accessibility tree, so `BC-O02` and `BC-S01` still read the whole trail at 320px, and in the Tab order. Checks of the collapsed trail and of 400% zoom therefore Tab through the trail rather than walking a fixed list of links: they require Tab to reach the parent link and each press to land on a later link, and `BC-V01-mobile` requires a visible ring wherever focus lands, so a repair that drops the hidden crumbs from the Tab order still passes them.

### Truncate variant

From 480px the truncate story's list does not wrap: it clips at the edge of its container and ends with an ellipsis, a variant the Sass comment calls opt-in. `BC-R03` and `BC-Z01` still require every crumb's whole label, the current page included, so their truncate tests are switched off by a known issue. At 480px the list also clips the third link and draws its ellipsis over the end of it, so that link's box is not its target and `BC-P01` measures only the first two of the truncate story's links there. Positive controls apply the repair in `fit.mjs`, which lets the list wrap between crumbs as the default list does, and show the same checks pass it.

### Right-to-left pages

`BC-R01-rtl` sets `dir="rtl"` on the root element and changes nothing else. USWDS hides horizontal overflow on `body`, so a user cannot scroll the page horizontally and only moving focus can; `BC-R01` and `BC-R01-rtl` therefore Tab through the collapsed trail and require the page to stay unscrolled, with the heading and the parent link inside the viewport, at every stop. The `sr-only` mixin places the hidden crumbs 999em off the left edge, inside a right-to-left page's scroll range, so Tab to a hidden crumb scrolls the page out of view. A positive control moves them off the inline start edge instead, which no page can scroll to, and passes. The `BC-R01` negative control shows the same mistake on a left-to-right page: Tab to a crumb moved off the right edge scrolls the page and fails.

### Visited links

The stories' empty hrefs point at the test page itself, so their links are visited. Browsers report a visited link's unvisited colors to scripts, so `BC-V03` reads the unvisited colors and `BC-V03-visited` measures the visited ones in screenshot pixels with `expectVisitedTextContrast` from `#support/color.mjs`: once a probe style shows every link rendered visited, each link's painted text, idle and then hovered, must be the color its `:visited` rules declare, `#54278f` idle and `#1a4480` hovered, and reach 4.5:1. Firefox paints a visited link's forced-colors focus ring in a color its computed style hides. `BC-V06` and the `BC-W01` focus checks therefore use the metadata integration, whose `javascript:void(0);` links are never visited; the icon checks use the default story.

### Separators and the back arrow

The separators and the back arrow are mask images on pseudo-elements, with no DOM geometry. `BC-V05`, `BC-V07` and `BC-W02` hide one icon at a time and compare the pixels, and wait for every mask to load after a resize, because the back arrow exists only below 480px. `BC-S03` reads Chromium's accessibility tree text, which is exactly the labels and the current page when the icons add nothing.

### Metadata markup

html-validate's HTML5 element metadata allows a `<meta>` element in body content only with `itemprop`, while HTML+RDFa 1.1 also allows one with `property`. The metadata integration's `BC-M01` checks allow both and keep every other rule; the other examples use the unchanged contract.

### No status or error checks

The breadcrumb announces no status and takes no input, so there are no live status (`L`) or error (`E`) checks.

### Native reader approach

`BC-N01` and `BC-N02` read from the before-control with the screen reader cursor, through `readUntil` from `#support/native/cursor-walk.mjs`, as the side navigation and list suites do, and enter a VoiceOver landmark or list group once when they stop on one. `BC-N01` reads to Home and `BC-N02` on to the current page, which is plain text that Tab never reaches. On the plain HTML probe VoiceOver stops on each number of the unstyled ordered list as its own item, so the walk to the current page allows for them; the breadcrumb's list has no markers. The current page names contain the words "federal contracting", so `speech.mjs` matches labels longest first and never reads them as the "Federal Contracting" link.

The crumbs are inline list items, so NVDA's browse mode reads the trail as lines of up to 100 characters, its default line length. One cursor step reads the landmark, the list, the three links and the start of the current page name; the next repeats "current page" and reads the rest of the name. NVDA speaks an item's states and role before its name, so `speech.mjs` gives each crumb on a line only the words between the label before it and its own name. It joins a next line to the line before only when the line before ends with the start of a label and the next line repeats the words spoken just before it, so `BC-N02` still needs the whole name and its current state.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `BC-COLLAPSED-LINK-FOCUS-HIDDEN` | USWDS defect | every environment | `BC-V01-mobile` |
| `BC-ICON-FORCED-COLORS` | USWDS defect | every environment | `BC-V07`, `BC-W02` |
| `BC-RTL-OFFSCREEN-LINK` | USWDS defect | every environment | `BC-R01-rtl` |
| `BC-TRUNCATE-CURRENT-PAGE-CUT` | USWDS defect | every environment | `BC-R03`, `BC-Z01` |
| `BC-WRAP-FOCUS-OBSCURED-FORCED-COLORS` | USWDS defect | `chromium`, `firefox`, `windows-contrast` | `BC-V06`, `BC-W01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `BC-V06`, `BC-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project breadcrumb/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the whole trail shows. `speech.mjs` removes every label and the fixture text before reading a role or state. On a step that reads several crumbs it reads a role or state only from the words between the label before and the label checked; otherwise it gives no state when a capture names another label. The sentinels contain the word "breadcrumbs", so a landmark name heard only in the fixture text never counts. The `BC-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the breadcrumb.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each describe applies its palette once and opens a headed Chromium page, waits for the browser to follow the palette, runs its tests on that page and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The breadcrumb shows no media, takes no input and has no sticky or overlaying parts, so media, error, input and focus-obscured criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. One row is partly tested: reflow leaves out whether showing only the parent link loses information a user needs. Link purpose is `shared`: whether a site's labels describe its pages is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS breadcrumb](https://designsystem.digital.gov/components/breadcrumb/), [USWDS breadcrumb accessibility tests](https://designsystem.digital.gov/components/breadcrumb/accessibility-tests/).
