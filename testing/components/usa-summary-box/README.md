# usa-summary-box accessibility tests

Vitest and Playwright tests against the real `usa-summary-box` Twig template and compiled USWDS assets. They cover the one shipped story and the same story with links to a page the browser has not visited: the rendered markup, the region named by its heading and the list of key points, reading order, keyboard and mouse activation, touch, target size, focus rings, text and link contrast, link underlines, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, focus below a consumer's sticky header, and NVDA and VoiceOver announcements on hosted runners. Checks run at 1280px and at 320px, where one link wraps onto two lines. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "summary-box/*"
```

This builds unchanged USWDS source, then runs every `summary-box/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "summary-box/chromium" -t SB-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-A01` axe reports no violations at 1280px and 320px in the story and the linked configuration, with controls for a link without text and pale item text. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-C01` the heading, the item sentences and the link labels are the reviewed wording, and every link is named by its label. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-K01` Tab reaches every link in order and then leaves. `SB-K02` Shift+Tab reaches every link in reverse order and then leaves. `SB-K03` Enter activates each focused link once and keeps focus. `SB-K04` focusing each link opens no window and changes no URL. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `SB-M01-template` raw Twig output for the story and the linked configuration has valid structure and unique IDs, with a duplicate attribute control. `SB-M01` each served page validates, with controls for a summary box rendered twice, a region labelled by a missing heading, a list with a paragraph child and an implicitly closed item. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SB-N00` prerequisites on a plain HTML probe: a named region announces its name, a level 3 heading, a list of four items and a link, and links in sentences announce their names and link role on Tab. `SB-N01` the screen reader cursor reaching the first link announces the region, its level 3 heading, a list of four items and the link role. `SB-N02` Tab announces each link's name and link role. |
| `speech.unit.test.mjs` | `unit` | `SB-N01` and `SB-N02` controls for the speech parsers in `speech.mjs`: the region name and role, the heading level, the link role apart from label words, attribution of a list announcement to the link it precedes and VoiceOver group interaction. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-O01` the heading and the items are shown top to bottom in reading order at 1280px and 320px. `SB-O02` the links are shown in reading order, the two links in one sentence included. Each check has a control. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-P01` links are at least 24px or spaced apart at 1280px. `SB-P02` every link is inline in a sentence at 1280px and 320px. `SB-P03` a link activates only when the mouse is released on it. `SB-P04` accessible names contain the visible labels. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-R01` a long heading, long items and long link labels wrap inside the viewport and the box's border with bullets beside the items at 320px. `SB-R02` text spacing keeps the heading, items and links readable inside the border at 1280px and, with long content, at 320px. Each check has a control, among them a clipped heading, a heading whose text runs onto the list, a box drawn under the content after it and a box of fixed height. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-S01` the region holds its heading and a list of four items with their sentences and links, compared as an accessibility snapshot. `SB-S02` exactly one region is named "Key information", by the visible heading alone. Each check has a control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `SB-T01` the content fits the device and a single-finger tap activates each link once. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `SB-T02` a trusted touch activates the first link only on release on it, and moving off before release cancels. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-V01` keyboard focus paints a ring on every link at 1280px and 320px. `SB-V02` focus rings have at least 3:1 contrast with their surroundings. `SB-V03` heading and item text has at least 4.5:1 contrast. `SB-V04` unvisited link text has at least 4.5:1 contrast idle and hovered. `SB-V04-visited` visited link text, read from pixels, has at least 4.5:1 contrast idle and hovered. `SB-V05` every link is underlined idle and hovered, visited or not. `SB-V06` forced colors keep a focus ring and an underline on every link. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `SB-V07` on a consumer page with a sticky header, each link Tab focuses comes into view below the header, uncovered, with a control for a header that fills the viewport. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SB-W01` keyboard focus stays visible on every link at 1280px and 320px and every link stays underlined in the linked configuration, in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SB-Z01` the content fits inside the viewport and the box's border, bullets stay beside the items and Tab reaches every link from 125% to 200% zoom, with a control for a box of fixed height. `SB-Z02` the same at 400% zoom, and with long content, with controls for an item that cannot wrap and a list without bullets. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openSummaryBox` fixture. |
| `fixture.mjs` | The summary box page server, the story and the linked configuration, the raw Twig markup, the consumer script that records activations, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The summary box's known issues. |
| `summary-box.mjs` | The link labels, heading and item sentences, the two viewports, the recorded activations (`recordsOf` from `#support/activation.mjs`), the focused link's position, the Tab walk over every link (`expectTabThroughLinks` from `#support/focus.mjs`) and the one-line premise of the 1280px checks. |
| `fit.mjs` | The fit check for the heading, items and links inside the viewport and the box's border, the long content used by reflow and zoom, and the marker check for the list's bullets. |
| `paint.mjs` | The focus ring walk, `expectFocusPaintedThroughLinks` from `#support/color.mjs` with `lineEnds` for the link that wraps, and the underline walk, shared by the visual and Windows tests. |
| `speech.mjs` | The native speech parsers for the region, the link role, list attribution and group interaction, the heading level through `spokenLevelsOfHeading` from `#support/native/speech.mjs`, and the cursor walk to a link with its step budget and the number of VoiceOver groups it may enter, built on the shared navigation link parsers and `readToLink` from `#support/native/link-walk.mjs`. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per example, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file between the `#before-summary-box` and `#after-summary-box` sentinels. Following a link would leave or reload the page, so a consumer script cancels each click and records the link's position in `window.summaryBoxClicks`. Fixtures never repair product behavior.

- Variants: `default`, the one shipped story. It passes no data, so every `placeholder_link` href renders empty and points at the page itself.
- Configurations: `linked`, the story with `placeholder_link` set to `/winter-storm-guide`, a page the browser has not visited.
- `?layout=sticky` adds the shared shell's sticky "Site header" above the example for `SB-V07`.
- `/native-prerequisite` serves the bare probe for `SB-N00`: a "Reader probe" region named by its level 3 heading through `aria-labelledby`, holding a list of four sentences, each with one link.

## Notes

### Visited and unvisited links

The story's empty hrefs point at the page itself, so browsers show every link as visited, and they hide visited colors from computed styles. `SB-V04-visited` therefore reads the visited text color from pixels, with and without the link's text paint, as the header suite does. `_usa-summary-box.scss` sets its own visited color only on `[href^="#"]` links, so the story's links take the global visited color. The computed contrast check (`SB-V04`), forced colors and Windows high contrast use the `linked` configuration, whose links are unvisited: in forced colors Firefox paints a visited link's focus ring in `VisitedText` (rgb(85, 26, 139)) while its computed outline color reads `LinkText` (rgb(0, 0, 238)), and the focus ring check matches the computed color. `SB-V05` checks underlines in both.

### The wrapped link

At 320px, 390px and 412px "your community’s warning system" wraps onto two lines. Its focus ring follows each line box rather than one rectangle, so `paint.mjs` checks a wrapped link with the `lineEnds` option of `expectFocusPaintedOnFocused`: each line's left and right ends, the first line's top and the last line's bottom. Checks that need one box per link (ring contrast, the underline walk, target size, mouse release) run at 1280px, where every link is on one line, and assert that first. At 320px `SB-P02` shows every link is inline in a sentence, which the target size inline exception covers.

### Heading fit

The heading's 1.1 line height puts its text rectangles about 2px above and 1px below its box without clipping (23.36px text in a 25.7px line). The fit check therefore holds the heading's text to the box's border, the viewport and the list rather than to the heading's own box: every line of text in the box must lie inside its border with no ancestor clipping it, the heading's last line must end above the list, and the box must end above the content after it.

### Template markup

The Twig hard-codes a level 3 heading and the ID `summary-box-key-information`, which `aria-labelledby` references. On the fixture page the heading follows the page's level 1 heading. A page that shows two summary boxes from this markup repeats the ID, which the `SB-M01` control shows validation rejects, so each box needs its own ID; the shipped story shows one.

### Sticky header example

`SB-V07` Tabs forward on a 390 by 650px page, so each link scrolls in from below the sticky header. At that width the second link wraps, and the hit test 2px inside its top edge checks its first line.

### Reused helpers

The fit, reflow and zoom checks use the shared list item fit, long item text, long label and marker checks from `#support/layout.mjs`, given the summary box's list and link selectors. The native tests use the shared list announcement, link role, list attribution and group interaction parsers, each given this page's labels and role words.

### No status or error checks

The summary box announces no status and takes no input, so there are no live status (`L`) or error (`E`) checks.

### Native reader approach

`SB-N01` reads from the before-control with the screen reader cursor, as the list and side navigation suites do. Its walk, `readToLink` from `#support/native/link-walk.mjs`, enters a VoiceOver region or list group at most twice when it stops on one. `SB-N02` Tabs through the six links and asserts DOM focus before the speech of each press.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SB-LINK-FOCUS-CONTRAST` | USWDS defect | every environment | `SB-V02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SB-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project summary-box/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so every link fits on one line. Safari reaches links through the driver's Option+Tab. `SB-N02` Tabs through the links with `expectEachTabAnnouncesLink` from `#support/native/link-walk.mjs`, which asserts DOM focus before each press's speech is read. `speech.mjs` removes every link label, the heading names and the fixture text before reading a role, and gives no role when a capture names another link, region or heading. The `SB-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the summary box.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the linked configuration in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The summary box shows no media, takes no input and shows nothing on hover or focus, so media, error, input and hover criteria are `not-triggered`, and page-wide criteria (bypass blocks, page title, language, consistent navigation) are `consumer-page`. Focus not obscured is a `consumer-example`: the summary box has no sticky part, so a sample page adds a sticky header. Link purpose is `shared`: the tests show each link's sentence and list item, and whether a site's pages match those sentences is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS summary box](https://designsystem.digital.gov/components/summary-box/), [USWDS summary box accessibility tests](https://designsystem.digital.gov/components/summary-box/accessibility-tests/).
