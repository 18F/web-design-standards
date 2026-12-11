# usa-alert accessibility tests

Vitest and Playwright tests against the real `usa-alert` Twig template and compiled USWDS assets. They cover the default, emergency, error, info, no-header, no-icon, slim, success and warning stories, the Test story of an alert holding nested lists, and a consumer form example that shows an error or a success alert after a submit: the rendered markup, the heading, text and alert role, keyboard and mouse activation of the alert's link, touch, target size, focus rings, text and icon contrast, the link underline, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, the form's error text and announcements, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the mobile layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "alert/*"
```

This builds unchanged USWDS source, then runs every `alert/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "alert/chromium" -t AL-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-A01` axe reports no violations at 1280px and 320px in every story, and in the consumer form example with the error alert and with the success alert shown, with an empty-link control. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-C01` the heading of the emergency, error, info, success and warning stories names its type first. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | In the consumer form example, `AL-E01` an empty submit shows an error alert whose text names the field and says how to fix it. `AL-E02` each submit replaces the previous alert with the one for its outcome. Each check has a control. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-K01` Tab reaches every link in order and then leaves. `AL-K02` Shift+Tab reaches every link in reverse order and then leaves. `AL-K03` Enter activates the focused alert link once and keeps focus. `AL-K04` focusing each link opens no window and changes no URL. Each check has a control. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | In the consumer form example, `AL-L01` Enter in the empty field or on Submit inserts the error alert with the alert role and focus stays. `AL-L02` a successful submit writes the success alert into the status region already on the page. Each check has a control. |
| `status.chromium.test.mjs` | `chromium` | `AL-L03` Chromium's accessibility tree exposes the consumer form example's error alert as an assertive alert and its success message in a polite status region, with their text. Each case has a control. |
| `markup.unit.test.mjs` | `unit` | `AL-M01-template` raw Twig output for every story and the Test story has valid structure and unique IDs, with a duplicate attribute control. `AL-M01` each served story and the consumer form example validate, with controls for a heading inside the alert's paragraph and a list item outside a list. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `AL-N00` prerequisites on a plain HTML probe: a level 4 heading is read with its level before the text, a link announces its name and role, an inserted alert and a status update are announced while focus stays on their buttons, and an inserted alert holding a level 4 heading and a paragraph is announced by both. `AL-N01` the screen reader cursor reads the error story's heading at level 4, then its text. `AL-N02` Tab to the alert's link announces its name and link role. `AL-N03` an empty submit of the consumer form example announces the error alert's heading and text. `AL-N04` a successful submit announces the success message. |
| `speech.unit.test.mjs` | `unit` | `AL-N01` to `AL-N04` controls for the speech parsers in `speech.mjs`: the heading level apart from other headings, reading order, VoiceOver alert group interaction, the link role apart from label words, and a message announced by its heading and its whole text. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-O01` at 1280px and 320px the heading of the emergency, error, info, success and warning stories is shown above the text, and in the Test story the issue paragraph, the alert's text and its list are shown top to bottom in reading order. `AL-O02` each nested list level is indented further than its parent. `AL-O01` has controls for a heading shown below its text and an issue paragraph shown below the alert, and `AL-O02` for a list without an indent. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-P01` every link sits inline among the words of its text, no line of it taller than the text around it, and takes the pointer at the center of every line at 1280px and 320px. `AL-P02` the alert's link activates only when the mouse is released on it. `AL-P03` accessible names contain the visible labels. Each check has a negative control, and `AL-P01` a positive control for a link wrapped over two lines. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-R01` a long heading and text wrap inside the viewport at 320px, clear of the icon. `AL-R02` text spacing keeps the alert's text inside the alert at 1280px and, with long text, at 320px. Each check has a control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-S01` each story's accessibility tree is the one its data implies: the level 4 heading before the text and its link, the Test story's nested lists, and the alert role only where the story sets it. `AL-S02` the type icon is a mask image with empty generated content. Each check has a control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `AL-T01` in the default, error, slim and Test stories the alert fits the device and a single-finger tap activates the alert's link once, with a control for a link that also activates on touch start. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `AL-T02` in the error and Test stories a trusted touch activates the alert's link only on release inside, and moving outside before release cancels. Each case has a control. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-V01` keyboard focus paints a ring on every link, at both ends of every line where a link wraps, at 1280px and 320px. `AL-V02` focus rings have at least 3:1 contrast with their surroundings. `AL-V03` text has at least 4.5:1 contrast, 3:1 for the large heading, and the hovered link stays at 4.5:1. `AL-V04` the alert's link is underlined idle and hovered. `AL-V05` the type icon has at least 3:1 contrast with the alert background. Each check has a negative control, and `AL-V01` and `AL-V02` a positive control. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | With forced colors emulated, `AL-V06` text stays readable, the link underlined and a focus ring on every link in the emergency, error and Test stories. `AL-V07` the type icon stays painted in every story with an icon. Each check has a negative control, and `AL-V07` a positive control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `AL-V08` on a page with a sticky header, each link of the error and slim stories brought into view by Tab stays visible below the header, with a control for a header that fills the viewport. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | In the error story, in the installed light and dark palettes, `AL-W01` text keeps its contrast, the link keeps its underline and keyboard focus paints a ring at 1280px and 320px. `AL-W02` the type icon stays painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | In every story, `AL-Z01` text fits clear of the icon, the Test story's list levels stay indented and Tab reaches every link from 125% to 200% zoom. `AL-Z02` the same at 400% zoom with long text. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `alerts.mjs` | Each story's type, heading, role, icon, list and links, the accessibility tree its data implies, the focused link and the Tab walk over every link (both built on `#support/focus.mjs`), the click and submission records (`recordsOf` from `#support/activation.mjs`), and the consumer form example's alerts and submit. |
| `assertions.mjs` | The 1280px and 320px viewports, the focus ring walk, `expectFocusPaintedThroughLinks` from `#support/color.mjs` with `lineEnds` for a wrapped link, and the contrast, underline, icon and forced-colors checks shared by the visual and Windows tests. |
| `browser.mjs` | The browser test with its `openAlert` fixture. |
| `fit.mjs` | The check that the alert's text fits unclipped, apart and clear of the icon (the apart check is `expectTextBlocksApart` and the icon check `expectBeforeBoxClearOfText`, both from `#support/layout.mjs`), the long text used by reflow and zoom, and the list indent check. |
| `fixture.mjs` | The alert page server, its variants, the `form` integration, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The alert's known issues. |
| `speech.mjs` | The pages' link labels and the native speech parsers for the heading level (`spokenLevelsOfHeading` from `#support/native/speech.mjs`, given the pages' heading names), reading order, alert group interaction, the link role and message announcements. The link announcement check is `expectLinkAnnounced` from `#support/native/link-walk.mjs`, given those labels. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON between the `#before-alert` and `#after-alert` sentinels, and `layout=sticky` adds a "Page alerts" sticky header above the example. The links' `javascript:void(0);` placeholder hrefs go nowhere, so a consumer script records each activation as the link's text in `window.alertClicks`, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default`, `emergency`, `error`, `info`, `no-header`, `no-icon`, `slim`, `success`, `warning` and `test`. `test` renders `test/test-patterns/test-usa-alert-lists.twig`: an issue link in a paragraph, then an alert holding a list nested three levels deep.
- Integrations: `form`, a consumer example with one "Full name" field and a Submit button. The consumer renders an error alert with the alert role and a success alert from the Twig file into templates. On submit it clears both, then inserts the error alert into an empty container when the field is empty, or writes the success alert into a `role="status"` region that is on the page before it, without moving focus, and records each outcome in `window.alertSubmissions` and each click the Submit button receives in `window.alertSubmitClicks`, which a submit that shows no alert prints with the form state. USWDS ships the alert's styles but no validation.
- `/native-prerequisite` serves the bare probe for `AL-N00`: a level 4 heading, a paragraph with a link, and buttons that insert an element with the alert role, write into an empty status region, and append an alert holding a level 4 heading and a paragraph from a template, as the form example appends its error alert.

## Notes

### Heading level and roles

`usa-alert.twig` always renders the heading as an `h4`, so the tests expect level 4. The error and emergency stories set `role="alert"` and the info, success and warning stories set no role, so they add nothing to the accessibility tree beyond their heading and text. `AL-S01` follows each story's data rather than requiring a role, and the consumer form example shows the role a consumer gives an error alert it inserts.

### Stories without a heading

The default, no-header, no-icon and slim stories have no heading. The no-header and slim stories show their type only by color and the icon, and the no-icon story by color alone; the story text never names a type. Whether a site's text states the type is site content, so 1.1.1 and 1.4.1 leave it to each site (`shared`).

### Story headings as reviewed copy

`AL-C01` pins the headings of the emergency, error, info, success and warning stories ("Emergency status", "Error status" and so on) as `reviewed-copy`. Unlike the table suite's captions, which are sample content, these headings are the only words in the examples that state an alert's type, so they are the pattern USWDS shows for naming it. A site writes its own headings, though, so the rows that rely on them (1.1.1, 1.4.1 and 2.4.6) claim only the examples and leave a site's headings to each site.

### Wrapped links

At the 412px width of the Pixel 7 emulation the alert's link wraps onto two lines in every story, so `AL-T02` touches the center of the link's first line through the `line` option of `centerOf` in `testing/support/touch.mjs`. At the 390px width of the sticky-header page the link fits on one line only in stories with an icon, and the sticky header check hit-tests the middle of the link's box, so `AL-V08` runs on the error and slim stories.

Linux Chromium sets the story text wider than the other browsers: the link measures 165px at 1280px, against 159px in Firefox, WebKit and macOS Chromium. So at 320px, where the text of a story with an icon is 200px wide, only Linux Chromium wraps the link over two lines. A wrapped link's box is neither its target nor the shape of its ring, so:

- Every link sits in a sentence, so `AL-P01` checks the inline exception of 2.5.8 with `expectInlineTargets` from `#support/target-size.mjs` instead of 24px or spacing with `expectTargetSizeMinimum`. Each link must be laid out inline among other words, no line of it taller than the text around it, and the pointer must reach it at the center of every line.
- `AL-V01`, `AL-V06` and `AL-W01` check the ring at each line end through the `lineEnds` option of `expectFocusPaintedOnFocused`, and `AL-V02` samples the contrast around each line with the `eachLine` option of `expectFocusRingContrastOnFocused`, both in `#support/color.mjs`. Chromium and WebKit merge the lines' outlines into one shape, so each line needs a ring at both ends, the first line on top and the last line at the bottom.
- The `AL-P01` and `AL-V01` controls narrow the text to 7em so the link wraps in every browser.

### Test stories out of scope

`test-alert-comparison.twig` and `test-alert-in-template.twig` in `packages/usa-alert/src/test/test-patterns/` place alerts beside site alerts, a banner, a side navigation and a footer. Those components have their own suites, and the alert markup they include is the same template, so no test opens them.

### Behavior not registered as a known issue

- No test measures the colored left bar. In the no-icon story, which has no heading, the bar and the tint are the only cues to the type, so 1.4.11 is partly tested, and a type shown by color alone is left to each site under 1.4.1. From the compiled colors the bar measures 1.97:1 (default), 2.02:1 (info, no-header, no-icon and slim), 2.78:1 (success), 1.49:1 (warning) and 3.64:1 (error) against the alert's background, and 2.24:1, 2.24:1, 3.14:1, 1.66:1 and 4.53:1 against a white page. The emergency bar is the color of its background and measures 6.8:1 against white.
- No test measures the visited link color, since the fixture's links never navigate.
- The alert's text sets no `overflow-wrap`, so an unbroken string wider than the text column does not wrap. At 320px a 33-character email address (`eligibility.questions@example.gov`) in the error story's text makes the page 326px wide in Chromium and 327px in Firefox, and 393px with text spacing. Breaking a long unbroken string is left to the site, so `fit.mjs` uses a short address and 1.4.10 and 1.4.12 are partly tested.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `AL-ICON-FORCED-COLORS` | USWDS defect | every environment | `AL-V07`, `AL-W02` |
| `AL-LINK-FOCUS-CONTRAST` | USWDS defect | every environment | `AL-V02` |
| `AL-NVDA-ALERT-HEADING` | Platform limitation | `windows-nvda` | `AL-N00`, `AL-N03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `AL-V06`, `AL-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project alert/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the desktop layout shows. Safari reaches links through the driver's Option+Tab. `AL-N01` reads from the before-control with the screen reader cursor, through `readUntil` from `#support/native/cursor-walk.mjs`, and enters a VoiceOver alert group once when it stops on one. `AL-N03` and `AL-N04` Tab past the field to Submit and press Enter, then check that focus stays on Submit and that the speech of that key holds the alert's heading and text. `speech.mjs` attributes a heading level or link role only when no other heading or link is named, and ignores fixture text containing the word "alert". The `AL-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the alert.

In four hosted runs VoiceOver passed every check. NVDA passed every check but `AL-N03` and, once it existed, the probe's alert with a heading: after the empty submit it said only "alert, Full name is missing. Enter your full name, then select Submit again.", without the heading "Check your information", and the probe's plain alert holding a heading was read as "alert, Probe alert body". NVDA speaks an inserted alert's role and description, which collects a paragraph's text but not a heading, so `AL-NVDA-ALERT-HEADING` switches off `AL-N03` and that probe in NVDA. `AL-N04` shows NVDA reads the success alert's heading and text in full from the status region.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the error story in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The alert shows no media, takes no input of its own and never changes on its own, so media, input and timing criteria are `not-triggered`. Error identification, error suggestion and status messages depend on how a site inserts its alerts, and focus not obscured on a sticky header, so 2.4.11, 3.3.1, 3.3.3 and 4.1.3 are `consumer-example`. Reflow, non-text contrast and text spacing are partly tested, as the notes above explain. Non-text content, use of color, link purpose and headings and labels are `shared`: the tests prove the alert's part, and whether a site's text states the type and its link text and headings describe their targets and alerts is left to each site, since the stories' link text is placeholder Latin. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS alert](https://designsystem.digital.gov/components/alert/), [USWDS alert accessibility tests](https://designsystem.digital.gov/components/alert/accessibility-tests/).
