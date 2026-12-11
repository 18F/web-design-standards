# usa-in-page-navigation accessibility tests

Vitest and Playwright tests against the real `usa-in-page-navigation` Twig templates, the shipped test-pattern stories and the compiled USWDS assets, with the USWDS script building the navigation from each page's headings. They cover the rendered markup before and after the script runs, the named navigation landmark and its list of links, the page's headings, the current link, keyboard and mouse jumps to a section, touch taps, target size, focus rings, contrast and non-color states, forced colors and Windows high contrast, focus beside a consumer's sticky header, reflow and text spacing, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px, reflow at 640px and 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "in-page-navigation/*"
```

This builds unchanged USWDS source, then runs every `in-page-navigation/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "in-page-navigation/chromium" -t IP-K03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-A01` axe reports no violations on every story once the navigation is built, after Enter jumps to a section, and when too few headings leave the navigation empty. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-C01` the title and landmark name describe links to this page. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `IP-W00` prerequisite: the installed palette is active and the browser follows it. `IP-W01` keyboard focus stays visible on the title and each link. `IP-W02` the current link stays apart from the others. Each runs in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-K01` Tab reaches every link in order and leaves the navigation both ways. `IP-K02` focusing the title or a link scrolls and opens nothing, with a control for a link that scrolls on focus. `IP-K03` Enter on a link moves focus to its section. `IP-K04` Tab after an Enter jump moves on from the section. `IP-K05` the title takes no action of its own on Enter or Space, with a control for a title that scrolls smoothly on Enter. `IP-K06` the section heading leaves the Tab order once focus moves on. `IP-K07` a clicked link keeps focus where Tab moves on in order. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-M01-script` the page keeps valid structure and unique IDs after the script builds the navigation and its anchors, including for repeated heading text, with a repeated anchor ID control. |
| `markup.unit.test.mjs` | `unit` | `IP-M01-template` raw Twig output for every story has valid structure and unique IDs, with duplicate attribute, doubled navigation and paragraph end controls. `IP-M01` each served story validates, with duplicate ID, missing closing tag and nesting controls. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-P01` moving off a link before release cancels the jump. `IP-P02` each link is at least 24px or spaced apart, with a control for a packed 12px link. `IP-P03` each link's accessible name contains its visible text, with a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-O01` the title and links read before the sections in the same order. `IP-O02` the title and links are shown top to bottom in document order. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-R01` every section heading fits without horizontal scrolling at 320px. `IP-R02` links wrap inside the navigation at 640px and Enter still jumps. `IP-R03` text spacing keeps the title and links readable. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `IP-Z01` links fit and Enter jumps to a section from 125% to 200% zoom. `IP-Z02` every section heading fits without horizontal scrolling at 400% zoom. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `IP-N01` Tab to the title announces it as a heading. `IP-N02` Tab to a link announces its name as a link. `IP-N03` Enter through the screen reader jumps to the section without losing focus. `IP-N04` Tab to the current link announces that it is current. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-S01` the navigation is a landmark named by its title with a list of links. `IP-S02` each link is named by its heading's text and points to that heading. `IP-S03` the script leaves the page's headings, names and levels unchanged. `IP-S04` the current link exposes its current state. `IP-S05` subsection links are exposed inside their sections. `IP-S06` too few headings build no navigation, list or links. |
| `speech.unit.test.mjs` | `unit` | `IP-N02` and `IP-N04` controls for the speech parsers: a current state spoken with a different link, a longer link name or the title, no state at all, the current location and current page phrases, and whole-word name matching. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `IP-T02` a trusted touch press jumps nowhere until release on the link, and moving outside before release cancels the jump. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `IP-T01` a single-finger tap on a link jumps to its section in landscape. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-V01` keyboard focus paints a ring on the title and each link. `IP-V02` focus rings have at least 3:1 contrast with their surroundings. `IP-V03` navigation text has at least 4.5:1 contrast idle, hovered and current. `IP-V03-visited` visited link text, idle and hovered, has at least 4.5:1 contrast. `IP-V04` the current link does not rely on color alone. `IP-V05` the current bar has at least 3:1 contrast with its background. `IP-V06` forced colors keep focus rings on the title and each link. `IP-V07` forced colors keep the current link apart from the others, with a positive control for a `ButtonText` bar. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `IP-V08` Enter moves focus to a section heading below a consumer's sticky header. `IP-V09` focused links stay visible below the sticky header. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openInPageNavigation` fixture. |
| `fixture.mjs` | The page server, its stories, configuration and sticky header example, the raw Twig markup and the CLI entry. |
| `fit.mjs` | Label-fit and viewport checks for the navigation and the section headings its links jump to. |
| `known-issues.mjs` | The in-page navigation's known issues. |
| `navigation.mjs` | Link labels per story, navigation locators, and Tab and Enter helpers. |
| `paint.mjs` | The focus walk over the title and links, ring contrast and the forced-colors current state check, shared by `visual.test.mjs` and the Windows tests. |
| `speech.mjs` | The native speech parser for the current state. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |
| `sticky-header.scss` | Unchanged USWDS Sass with `$theme-in-page-nav-top` raised to clear the example's sticky header, served as `sticky-header.css`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file of each `usa-in-page-navigation.stories.js` export with that story's args, and the default story with `usa-in-page-navigation.json`. The template renders its own `<main>` beside the navigation, so the example sits directly in `<body>` inside `#in-page-navigation-example`, between the `#before-in-page-navigation` and `#after-in-page-navigation` buttons, instead of inside the shared shell's `<main>`. Fixtures never repair product behavior.

- Variants: `default`, `custom-content-selector`, `custom-header-selector`, `hidden-headers`, `minimum-headers` and `nested-headers`.
- Configurations: `below-minimum`, the minimum headers story with its documented `minimumHeaderCount` control raised above the page's heading count, so the script builds no navigation.
- Integrations: `sticky-header`, the default story below a 4rem sticky site header, with the documented `data-scroll-offset` set to clear it and `sticky-header.scss` raising the aside's sticky top. The compile takes seconds, longer than a page load may, so it runs when the fixture server starts, and only in the file that opens this page: `startFixtureServer({ stickyHeader: true })`.

## Notes

### Shipped test stories

The Test stories (custom content selector, custom header selector, hidden headers, minimum headers and nested headers) are shipped Storybook stories with their own markup, each showing one of the script's documented options on a real page: another content region, every heading level, headings hidden with CSS, a lower heading minimum and headings inside other components. The script is the component, so each is a variant and gets the checks its option can change: markup, axe and semantics on every story, and keyboard, pointer, reading order, copy, contrast, reflow, zoom and touch where its links or layout differ from the default.

### Padded layout

Stories ship in Storybook's default padded layout, so the example gets its 1rem padding. The nested headers story's card group has -8px side margins that assume that gutter and would otherwise leave the page.

### Visited links

Browsers report a visited link's unvisited colors to scripts, so `IP-V03` reads the colors of links never visited. `IP-V03-visited` points every link at the page itself, which shows it visited, and measures it in screenshot pixels with `expectVisitedTextContrast` from `#support/color.mjs`: each link must paint the color its `:visited` rules declare, at 4.5:1. A visited link stays `#005ea2`, also when hovered on the `#f0f0f0` hover fill (5.90:1), where an unvisited one turns `#1a4480`; the current link stays `#1b1b1b`. The script's observer finds the current link by its href, so the check waits for it to mark one before emptying the hrefs and expects the mark to stay.

### Narrow viewports

USWDS hides the navigation below the 640px tablet breakpoint. The 320px reflow check and the 400% zoom check therefore cover the section headings the links jump to, and the 640px reflow check covers the navigation at its narrowest. Both emulated phones are narrower than 640px in portrait, so the touch tests turn them to landscape.

### Scroll timing

A jump scrolls smoothly: measured at 230 to 347ms in Chromium and WebKit and 586ms in Firefox. Tests wait for the scroll to end at the source (`settleScroll` from `#support/isolation.mjs` polls the scroll position every animation frame), never for a fixed time. Safari's native driver cannot run that function, so `IP-N03` polls the jump's result instead.

### Paragraph end in the custom header selector story

That story opens its instructions with a paragraph that a list ends implicitly. HTML allows that end, and the project's `no-implicit-close` rule is stricter, so that story alone is validated without it and keeps every other rule. A control proves the rule would catch it.

### Lanes not used

The navigation takes no input and shows no errors (lane E) and has no live status or announcement besides its links (lane L), so neither lane has tests.

### Behavior not registered as a known issue

- The title is a Tab stop with no action: `createInPageNav` in `packages/usa-in-page-navigation/src/index.js` sets `tabindex="0"` on `.usa-in-page-nav__heading`. Enter does nothing there, Space scrolls the page one screen exactly as it does with nothing focused (680px in Chromium and WebKit, 688px in Firefox, in a 720px-high window), and Tab moves on to the first link, so focus order stays logical (`IP-K05`, `IP-K01`). It adds one Tab stop in Chromium, Firefox and WebKit.
- A click keeps focus on the link while Enter moves it to the section: `handleClickFromLink` only scrolls, while `handleEnterFromLink` focuses the heading. The next Tab after a click moves on from the link in Chromium, Firefox and WebKit (`IP-K07`).
- With the default `data-scroll-offset` of 0, `handleScrollToSection` scrolls the focused heading to the viewport top: its top edge lands 0.80px (Chromium), 0.64px (WebKit) and 1.45px (Firefox) below the top, so the top of its 4px focus outline, offset 0, is cut off. The other three sides stay painted.
- In the hidden headers story, `getSectionHeadings` removes headings hidden with `display` or `visibility` but keeps the one hidden with `opacity: 0`, so its link jumps focus to an invisible heading in Chromium, Firefox and WebKit. The story shows that choice, and no shipped page hides a heading that way.
- On an emulated iPhone 13 in landscape, the aside's last link ends at 391.28px in a 390px-high viewport, 1.28px below the edge, until the page scrolls.
- A URL hash on load scrolls its section to 1px from the viewport top (`scrollToCurrentSection` from `init`) in Chromium, Firefox and WebKit.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `IP-CURRENT-BAR-FORCED-COLORS` | USWDS defect | every environment | `IP-V07`, `IP-W02` |
| `IP-CURRENT-STATE-MISSING` | USWDS defect | every environment | `IP-N04`, `IP-S04` |
| `IP-SUBSECTION-RELATION-MISSING` | USWDS defect | every environment | `IP-S05` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `IP-V06`, `IP-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project in-page-navigation/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, both wide enough to show the navigation, and the first link is current on load at both sizes. The tests start from the button before the navigation and press Tab until the target has focus, through `tabToSelector` from `#support/native/tab-walk.mjs` (Safari through the driver's Option+Tab). The current state announcement is checked after the DOM shows the focused link as current, and `speech.mjs` rejects a state spoken with another link or the title. In browse mode NVDA can activate the link itself, which takes the click path and leaves focus on the link, while a key press that reaches the script's Enter handler moves focus to the heading. `IP-N03` therefore accepts either and requires the jump, the hash and the heading in view. The native tests cover the default story only.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each palette is applied once per `describe`, and its tests share one headed Chromium page, so a run makes two palette round trips. The `IP-W00` prerequisite asserts that forced colors is active, the browser's `Canvas` and `CanvasText` match the installed colors, and the palette has the expected polarity and contrast. The tests cover the default story: focus on the title and each link, and the current link's state.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The navigation shows no media and takes no input, so media, input and error criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. Focus not obscured is `consumer-example`, because only a page with a sticky header can cover focus, and pointer gestures are `device-emulation`, because only the touch tests tap. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS in-page navigation accessibility tests](https://designsystem.digital.gov/components/in-page-navigation/accessibility-tests/), [W3C technique ARIA11: landmarks](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA11).
