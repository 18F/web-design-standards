# usa-site-alert accessibility tests

Vitest and Playwright tests against the real `usa-site-alert` Twig template and compiled USWDS assets. They cover the Twig default and the info, emergency, emergency list, emergency without a heading, emergency without an icon and slim emergency stories: the rendered markup, the named region, its level 3 heading, message and list, link focus order and activation, mouse and touch activation, target size, focus rings, text, link and status icon contrast, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the mobile layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "site-alert/*"
```

This builds unchanged USWDS source, then runs every `site-alert/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "site-alert/chromium" -t SA-V01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-A01` axe reports no violations at 1280px and 320px in every story, with an empty-link control. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-C01` the region name, heading, message and link labels of every story carry the shipped wording, and each link is named by its label. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SA-W01` keyboard focus paints a ring on every link of the emergency list at 1280px and 320px, and `SA-W02` its status icon stays visible, in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-K01` Tab reaches every link in order and then leaves, in every story. In the default and emergency list stories, `SA-K02` Shift+Tab reaches every link in reverse order and then leaves, `SA-K03` Enter activates each focused link once and `SA-K04` focusing each link opens no window and changes no URL. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | Each story is checked twice: `SA-M01-template` the raw Twig output, before a DOM parser can repair it, has valid structure and unique IDs, with a duplicate attribute control, and `SA-M01` the served page the browser tests load validates, with controls for a list item outside a list, a link nested in another link and an implicitly closed list item. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-P01` links are at least 24px or spaced apart at 1280px. `SA-P02` at 320px a link that is not sits inline in the sentence of its message, with nothing over the center of any of its lines, measured with `measureInlineTargets` and `inlineTargetProblems` from `#support/target-size.mjs`. `SA-P03` in the default and emergency list stories a link activates only when the mouse is released on it. `SA-P04` accessible names contain the visible labels. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-O01` the heading, each block of the message and the page content after the site alert are shown in reading order at 1280px and 320px, with controls for a heading shown below its message and a site alert pinned below the page content. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-R01` a long message wraps inside the viewport at 320px, clear of the status icon. `SA-R02` text spacing keeps the message readable at 1280px and, with a long message, at 320px. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SA-Z01` the message fits and Tab reaches every link from 125% to 200% zoom. `SA-Z02` the same at 400% zoom. Each check has a control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SA-N00` prerequisites on a plain HTML probe: a named region announces its name and role and a level 3 heading, a link announces its role and a list announces three items. `SA-N01` reading into the default and slim emergency stories announces the region name and role. `SA-N02` the default and emergency headings announce level 3. `SA-N03` Tab to each link announces its name and link role. `SA-N04` the emergency list announces a list of three items. |
| `semantics.chromium.test.mjs` | `chromium` | `SA-S02` Chromium's accessibility tree holds the message text of every story and no image or text from the status icon, with controls for an icon with generated text and an icon drawn as an image with alternative text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SA-S01` the region holds the level 3 heading where the story has one and the message paragraph or list with its links, compared as an accessibility snapshot, with controls for a heading styled as bold text, a message list without its list role and a site alert without a region name. |
| `speech.unit.test.mjs` | `unit` | `SA-N01` to `SA-N04` controls for the speech parsers in `speech.mjs`: the region name and role, with a region name read with its commas rejected, the heading level and link role apart from heading and label words, attribution of a list announcement to the item it precedes and VoiceOver group interaction. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `SA-T02` in the default and emergency list stories a trusted touch activates each link only on release inside, and moving outside before release cancels. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `SA-T01` the message fits the device and a single-finger tap activates each link once, in every story. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | In every story, `SA-V01` keyboard focus paints a ring on every link and `SA-V02` focus rings have at least 3:1 contrast with their surroundings at 1280px and 320px, `SA-V03` heading, message and link text has at least 4.5:1 contrast idle and hovered and `SA-V04` links are underlined idle and hovered. In the stories with an icon, `SA-V05` the status icon has at least 3:1 contrast at 1280px and 320px, through `atEachViewport` from `#support/rows.mjs`, and `SA-V06` forced colors keep it visible. `SA-V07` forced colors keep a focus ring on every link of the default and emergency list stories. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openSiteAlert` fixture. |
| `fixture.mjs` | The site alert page server, its variants and page shell, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The site alert's known issues. |
| `site-alert.mjs` | Each story's region name, heading, status icon, link labels and blocks of text, the shared selectors and viewports, and the Tab walk over every link, `expectTabThroughLinks` from `#support/focus.mjs`. |
| `fit.mjs` | The message fit check (inside the viewport, unclipped, no overlap, clear of the status icon through `expectBeforeBoxClearOfText` from `#support/layout.mjs`) and the long message used by reflow and zoom. |
| `paint.mjs` | The focus ring walk, `expectFocusPaintedThroughLinks` from `#support/color.mjs` with `eachLine`, and the status icon paint check shared by the visual and Windows tests. |
| `speech.mjs` | The pages' link labels and the native speech parsers for the region, heading level (`spokenLevelsOfHeading` from `#support/native/speech.mjs`, given the pages' headings), link role and list attribution. The Tab walk through the links is `expectEachTabAnnouncesLink` from `#support/native/link-walk.mjs`, given those labels. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). The site alert spans the window above the page content, so the page puts the upstream Twig output with each story's JSON directly in `<body>`, in `#site-alert-example` between the `#before-site-alert` button and a `<main>` with a level 1 heading, a paragraph and the `#after-site-alert` button. The links' `javascript:void(0);` placeholder hrefs go nowhere, so a consumer script records each activation as the link's position in `window.siteAlertClicks`, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default` (the Twig default, which is gray with no icon), `info`, `emergency`, `emergency-list`, `emergency-no-header`, `emergency-no-icon` and `emergency-slim`. The stories name each region "Site alert" followed by zero to six commas, so each example has its own name.
- Integrations: none. A sticky header example cannot cover a site alert link (see the notes).
- `/native-prerequisite` serves the bare probe for `SA-N00`: a "Reader probe" region with a level 3 heading, a paragraph with one link and a list of three items.

## Notes

### Heading line height

`alert-styles` in `packages/uswds-core/src/styles/mixins/helpers/alert-status-styles.scss` sets the heading to line height token 1, which compiles to 0.9: 21.024px lines for 23.36px text in `chromium`. The glyphs of a one-line heading reach 29px, past its 21px box, by design rather than as clipping. `fit.mjs` therefore checks the heading with `expectTightLabelsFit`, which allows glyphs past a tight line box but not past the viewport or under another element, scrolling each block into view first because at 400% zoom the emergency list is taller than the 218px viewport. A separate check, `expectTextBlocksApart` from `#support/layout.mjs`, requires that no line of one block overlaps a line of another.

### Wrapped links

At 320px "and another link" in the emergency list wraps onto two lines in `chromium` and `firefox`, and the browser paints one outline around each line. `SA-V01`, `SA-V07` and `SA-W01` check the ring around each line with the `eachLine` option of `expectFocusPaintedOnFocused`, and `SA-V02` samples the contrast around each line with the same option of `expectFocusRingContrastOnFocused`. Sampled around the whole two-line box instead, the pixels just inside the ring land on the other line's ring in `chromium` on Linux, and a white ring then measures 1:1 against itself. `SA-P02` accepts the wrapped link's small boxes only because it sits inline in the sentence of its list item, which the target size exception allows, and its control shows the check failing for a wrapped link alone in its list item.

### No focus-obscured check

A site alert spans the top of the page, before the header and the content, as the fixture places it. Unlike the banner and alert suites, which test 2.4.11 on a sticky header example, the site alert's place above the header is what keeps its links clear. A sticky header after it sticks only once the page scrolls past the header's own position, which is below every link in the site alert, so whenever a browser scrolls a focused link into view the header is still in its place below the link. In a probe with a 120px sticky header after the emergency list and a long page, Shift+Tab from the bottom to each link scrolled `chromium` and `firefox` back to `scrollY` 0, with the header below both links. 2.4.11 is therefore `not-triggered` rather than tested on a consumer example.

### No status or error checks

The site alert has no script and no live region: it is page content that USWDS never inserts or updates. It takes no input, so there are no live status (`L`) or error (`E`) checks.

### Native reader approach

`SA-N01`, `SA-N02` and `SA-N04` move the screen reader cursor from the before-control into the site alert, through `readUntil` from `#support/native/cursor-walk.mjs`, as the list suite does, and enter each VoiceOver region or list group it stops on. `SA-N03` Tabs from the before-control and asserts DOM focus before each Tab's speech. `speech.mjs` removes the fixture text first, since the sentinels, the level 1 heading and the page text all contain the words "site alert".

### Behavior not registered as a known issue

- The 8px bar on the alert's left edge contrasts 1.97:1 (`#a9aeb1` on `#f0f0f0`) with the fill in the default story and 2.02:1 (`#00bde3` on `#e7f6f8`) in the info story, and 2.24:1 with the white page; the fills themselves contrast only 1.14:1 and 1.11:1 with the page. The bar marks no component, state or type a user has to find: the heading, the message and, in the info and emergency stories, the icon say what the alert is, and its links have their own focus rings. It is decoration, so no check requires 3:1 of it, and the 1.4.11 row says so. In the emergency stories the bar is the fill color, `#9c3d10`, 6.80:1 against the page.
- The region names end in up to six commas ("Site alert,,,,,,"), which keep the stories apart on one documentation page. `SA-C01` compares the name without them. Neither NVDA nor VoiceOver speaks a comma at its default punctuation level, so at that level `SA-N01` fails if the slim story's region announcement says "comma"; a user who raises the punctuation level may hear them.
- The template hardcodes `<h3>` for the heading, so `SA-S01` and `SA-N02` assert level 3. Whether level 3 fits a site's outline is the site's choice.
- The stories' links are placeholders ("a link", "and another link"), and their sentences do not say where they go either. Each link is named by its label and sits inline in the sentence of its message, which is what `SA-S01` shows; whether a site's own links say where they go is left to each site under 2.4.4.
- The emergency story without an icon shows its type only by its fill color. Whether a site's message says in words that it is an emergency is the site's wording, so 1.4.1 leaves it to each site.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SA-ICON-FORCED-COLORS` | USWDS defect | every environment | `SA-V06`, `SA-W02` |
| `SA-LINK-FOCUS-CONTRAST` | USWDS defect | every environment | `SA-V02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SA-V06`, `SA-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project site-alert/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the desktop layout shows. Safari reaches links through the driver's Option+Tab. `SA-N03` and the link prerequisite Tab through the links with `expectEachTabAnnouncesLink` from `#support/native/link-walk.mjs`, which asserts DOM focus before each press's speech is read, and the list prerequisite reaches the probe link with `tabToLink`. `speech.mjs` accepts a region announcement only when it says no "comma", so a reader that spoke the slim story's six trailing commas, which neither does at its default punctuation level, would fail `SA-N01`. It reads a heading level or link role only apart from the heading's or label's own words, gives none when the speech names another heading or link, and attributes a list announcement only to the cursor steps up to the item it precedes. The `SA-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the site alert. The NVDA and VoiceOver phrasing is unverified until the first hosted run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the emergency list in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The site alert shows no media, takes no input, has no script or live region and sits at the top of the page with no sticky or overlaying parts, so media, error, input, status message and focus-obscured criteria are `not-triggered`, and criteria that span pages are `consumer-page`. Non-text content, use of color, link purpose and headings and labels are `shared`: the tests show the stories' structure, icons and link placement, and whether a site's own message, heading and link text describe its alert is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS site alert](https://designsystem.digital.gov/components/site-alert/), [USWDS site alert accessibility tests](https://designsystem.digital.gov/components/site-alert/accessibility-tests/).
