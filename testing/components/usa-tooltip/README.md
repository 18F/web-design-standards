# usa-tooltip accessibility tests

Vitest and Playwright tests against the real `usa-tooltip` Twig templates, its three upstream test patterns and compiled USWDS assets. They cover the rendered markup, trigger names, roles and tooltip descriptions, exposure of shown and hidden tooltips, reading order, keyboard focus and Escape, pointer hover, persistence and cancellation, touch taps, target size, focus rings and tooltip text contrast, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, the sticky header focus check, the reviewed wording and NVDA and VoiceOver announcements on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "tooltip/*"
```

This builds unchanged USWDS source, then runs every `tooltip/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "tooltip/chromium" -t TT-P01
```

On macOS, WebKit skips every test; run the WebKit projects in the Linux container with `npm run test:accessibility:linux -- --project "tooltip/webkit" --project "tooltip/webkit-touch"`.

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-A01` axe reports no violations in every story. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-C01` each trigger's visible label, alt text or aria-label and its tooltip text match the reviewed wording in every story. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-K01` Tab and Shift+Tab visit every trigger in order and leave the demo. `TT-K02` focus shows each tooltip, which stays through a minute's rest until focus leaves. `TT-K03` Escape hides the tooltip and keeps focus on its trigger. `TT-K04` focusing a trigger does not click, navigate or open a window, with a control for a trigger that clicks on focus. |
| `markup.unit.test.mjs` | `unit` | `TT-M01-template` raw Twig output for every story has valid structure and unique IDs, with duplicate attribute and misclosed link controls. `TT-M01` each served story validates, with duplicate ID and nesting controls. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `TT-N01` Tab onto a button trigger announces its label, button role and tooltip text. `TT-N02` the same for an image link trigger in the footer. |
| `speech.unit.test.mjs` | `unit` | `TT-N01` and `TT-N02` controls for the speech check: the label, role and tooltip text of a button and a link, alone, as separate phrases and running into the next trigger. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-O01` without CSS each tooltip reads right after its trigger, and only while shown, with a control for a hidden tooltip left in the tree. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-P01` the pointer moves onto each tooltip without hiding it. `TT-P02` each tooltip stays shown through a minute's rest under the pointer. `TT-P03` Escape hides each tooltip without a pointer move. The hover checks leave out triggers an image fills (see Notes). `TT-P04` every trigger, and in the footer every link, is at least 24px or spaced apart. `TT-P05` mouse activation happens on release and moving off cancels it. `TT-P06` visible labels are part of the trigger names. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-R01` each tooltip fits beside its trigger at 320px, with controls for a tooltip past the right edge, one over its trigger and one that widens the page. `TT-R02` text spacing keeps each tooltip readable beside its trigger, with a fixed-height control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-S01` each trigger keeps its role and name and points to one element with the tooltip role holding its text. `TT-S02` each tooltip is aria-hidden exactly while not shown, on load, on focus, after Escape and under the pointer. |
| `semantics.chromium.test.mjs` | `chromium` | `TT-S03` the accessibility tree Chromium hands to screen readers exposes each tooltip, with the tooltip role, only while shown. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `TT-T01` a trusted single-finger tap shows each trigger's tooltip and activates it once, and a tap beside it hides the tooltip. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `TT-T02` touch down does nothing, release inside activates once, and moving outside before release cancels. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-V01` keyboard focus paints a visible ring on each trigger. `TT-V02` tooltip text has at least 4.5:1 contrast with its background in every position. `TT-V03` focus rings have at least 3:1 contrast with adjacent colors. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-V05` each focused trigger stays visible below the sticky header and its own tooltip, with controls for a header that fills the viewport and a tooltip painted over its trigger. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `TT-V04` forced colors keep tooltip text and focus rings visible, with text contrast and focus ring controls. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `TT-W01` tooltip text and focus rings stay visible in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `TT-Z01` tooltips fit beside their triggers and Escape hides them from 125% to 200% zoom. `TT-Z02` the same at 400% zoom. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openTooltip` fixture. |
| `fixture.mjs` | The tooltip page server, its variants, the raw Twig renderer for the markup checks, the consumer script that records trigger clicks, and the CLI entry. |
| `known-issues.mjs` | The tooltip's known issues. |
| `tooltips.mjs` | The shipped triggers of each story with their roles, names, tooltip text and whether an image fills them, the triggers pointing at can show, trigger and tooltip locators, the recorded clicks (`recordsOf` from `#support/activation.mjs`), shown and exposed tooltip readers, and the hover helpers `hoverTrigger`, `moveOntoTooltip` and `expectHoverable`. |
| `assertions.mjs` | The sentinel locator, the per-trigger focus walk, and the focus ring, ring contrast, tooltip text contrast and tooltip fit assertions. |
| `speech.mjs` | The native speech check for a trigger's label, role and tooltip text. |
| `zoom.mjs` | The zoom driver: `openZoomedTooltip`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). Each story renders its Twig file with no arguments, exactly as it stands. The sentinels are the `#before-tooltip` and `#after-tooltip` buttons around `#tooltip-example`, and `/img/` serves the built sprite and footer images the templates reference.

- Variants: `default` and `utility` are the two Storybook stories. `test`, `no-wrapper` and `non-button` are the upstream test patterns in `src/test/test-patterns/`, rendered as variants because only they have link, image, text and footer triggers: `test` puts image link triggers in a footer and utility-class buttons with a long right-hand tooltip, `no-wrapper` authors a button and a link without the wrapper the script adds, and `non-button` has an icon, a link and a span.
- Integrations: none.
- `layout=sticky` adds a sticky header for the focus-obscured check.

The consumer script records clicks on triggers without handling them. Fixtures never repair product behavior.

## Notes

### Story coverage

Each story runs the checks its triggers can fail. The `test` story skips `TT-K01` because its footer links sit between the triggers in Tab order (`TT-K02` still Tabs to each trigger in turn), and skips `TT-P02` and `TT-P03` because its buttons repeat the utility story's and pointing at its image links shows nothing. After setup the `no-wrapper` story renders the default story's triggers, so it runs the axe, copy, markup, Tab order, Escape, hover, fit, sticky header and tap checks that exercise setup and its stray trigger, and skips the rest. The `non-button` story skips the tap and cancellation checks because its link leaves the page when activated and its span activates nothing.

### Errors and status

The tooltip takes no input and announces no status, so the suite has no error (`E`) or live status (`L`) checks.

### Touch taps

A tap shows a tooltip through the trigger's mouseover handler, and only the wrapper's mouseleave handler hides it, when the next tap lands elsewhere, so `TT-T01` taps empty page beside each trigger before the next and checks that the tooltip hides. Otherwise the shown tooltip lies over the next trigger and takes the tap.

### Viewport width

The fit assertion requires each tooltip and its text inside the viewport and also that the document is no wider than the viewport, because a trial position past the edge widens the page even when the final one fits.

### Behavior not registered as a known issue

Observed in `packages/usa-tooltip/src/index.js`:

- The `mouseover focusin` handler passes `e.target`, the element under the pointer, to `getTooltipElements`, which takes that element's parent as the wrapper. When the pointer lands on an image inside a trigger, the parent is the trigger, which holds no tooltip, so `showToolTip` throws a TypeError and nothing shows. Measured on the footer social links in `chromium`, `firefox` and `webkit`, and on the icon in `chromium` and `firefox`, which target its `use` element; `webkit` targets the `svg` itself and shows its tooltip. Focus lands on the trigger itself, so Tab still shows all of these tooltips and a tap shows the footer links' (`TT-K02`, `TT-T01`), and each trigger's name and tooltip text still reach assistive technology. A tooltip that never appears on hover has nothing to keep hoverable, so the hover checks leave out the triggers marked `imageFilled` in `tooltips.mjs`.
- On an emulated iPhone in `webkit-touch`, after the RSS Feed tooltip shows, the document's `scrollWidth` stays 456px in the 390px viewport, although no element's box reaches past 390px. The tap still lands and the tooltip shows, so `TT-T01` passes.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `FT-CONTACT-TARGET-SIZE` | USWDS defect | every environment | `TT-P04` |
| `FT-SOCIAL-LINK-FOCUS-CONTRAST` | USWDS defect | every environment | `TT-V03` |
| `TT-ICON-SIDE-POSITION` | USWDS defect | every environment | `TT-R02` |
| `TT-LONG-TOOLTIP-TAP-SCROLL` | USWDS defect | `chromium-touch` | `TT-T01` |
| `TT-NO-WRAPPER-LINK-UNCLOSED` | USWDS defect | every environment | `TT-K01`, `TT-M01`, `TT-M01-template`, `TT-S01` |
| `TT-OFFSCREEN-TRIGGER-POSITION` | USWDS defect | `webkit` | `TT-R01` |
| `TT-RIGHT-BUTTON-DUPLICATE-TITLE` | USWDS defect | every environment | `TT-M01`, `TT-M01-template` |
| `TT-SCENARIO-LIST-NESTING` | USWDS defect | every environment | `TT-M01`, `TT-M01-template` |
| `TT-SPAN-NAME-MISSING` | USWDS defect | every environment | `TT-S01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `TT-V04` |

`FT-CONTACT-TARGET-SIZE` and `FT-SOCIAL-LINK-FOCUS-CONTRAST` are registered by the footer suite: their causes are in `_usa-footer.scss`, and the test pattern renders a footer whose phone and email links wrap at 1280px and whose social links are tooltip triggers. In this suite they switch off only test pattern checks.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project tooltip/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Both tests Tab from the control before the demo through `tabToLabel` from `#support/native/tab-walk.mjs`, check that focus reached the trigger and its tooltip is shown, then check the speech for that Tab: the trigger's label, its role, the tooltip text from aria-describedby and no other trigger's label.

## Windows high contrast

The `windows-contrast` job of the same workflow installs the real Windows light and dark contrast palettes on a disposable GitHub-hosted runner and runs a headed browser that follows them. The driver refuses to start anywhere else. The page runs with reduced motion, as the browser projects do, so a tooltip is measured only once it is fully shown, and each check first parks the headed browser's pointer in the page corner, since a pointer resting on a trigger shows its tooltip.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The tooltip takes no input and shows no media, so input, error and media criteria are `not-triggered`, pointer gestures are checked on emulated phones, and the focus-obscured criterion is checked on a consumer example with a sticky header. A passing test establishes only its named example, never a whole criterion. Source: [USWDS tooltip accessibility tests](https://designsystem.digital.gov/components/tooltip/accessibility-tests/).
