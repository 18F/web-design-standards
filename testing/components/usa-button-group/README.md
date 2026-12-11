# usa-button-group accessibility tests

Vitest and Playwright tests against the real `usa-button-group` Twig template, its text-wrapping and nested test patterns, and compiled USWDS assets. They cover the rendered markup, list structure, roles, names and disabled and current states, keyboard, mouse and touch activation, target size, reading order, focus rings and contrast in each state, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400% and text-only zoom, and NVDA and VoiceOver announcements on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "button-group/*"
```

This builds unchanged USWDS source, then runs every `button-group/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "button-group/chromium" -t BG-V04
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-A01` axe reports no violations in every story and configuration, with controls for an unnamed segment and a list child that is not a list item. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-K01` Tab and Shift+Tab visit focusable buttons in order and leave the groups. `BG-K02` Enter activates each enabled button once. `BG-K03` Space activates each enabled button once on release. `BG-K04` and `BG-K05` Enter and Space follow each enabled link. `BG-K06` aria-disabled buttons ignore Enter and Space. `BG-K07` focusing a control does not click, navigate or change the buttons. `BG-K02` to `BG-K05` and `BG-K07` run in each story. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `BG-M01-template` raw Twig output for every story and configuration has valid structure and unique IDs, with a duplicate attribute control. `BG-M01` each served page validates, with duplicate ID, item outside its list, button directly in the list and missing closing tag controls. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `BG-N01` Tab announces each control's label and role. `BG-N02` browse navigation announces the group as a list of two items. `BG-N03` Tab announces an aria-disabled button as unavailable. `BG-N04` browse navigation announces a disabled button as unavailable. `BG-N05` Tab announces the filled segment as the current choice. |
| `speech.unit.test.mjs` | `unit` | `BG-N01` to `BG-N05` controls for the speech parsers: a control's name and role, the list and its size, the unavailable state and the current segment's state, alone, beside a neighbor and across browse lines. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-O01` controls are read in the order they are shown at 1280px and at 320px, with a control for a group shown in reverse. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-P01` clicking a disabled or aria-disabled button sends no click to the page. `BG-P02` mouse activation happens on release and moving off cancels it, for every enabled control in each story. `BG-P03` every enabled control is at least 24px or spaced apart at 1280px and at 320px, stacked or side by side. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-R01` every control fits at 320px, with controls for a label that cannot wrap, a button drawn over its neighbor and a segment overlapping its neighbor by two strokes at 1280px, and positive controls for segmented rows allowed to wrap. `BG-R02` text spacing keeps labels readable, with a fixed-width control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-S01` each group is a list with one control in each item. `BG-S02` every control is a typed button or a link named by its visible text. `BG-S03` only disabled and aria-disabled buttons are exposed as disabled. `BG-S04` the filled segment is exposed as the current choice. Each check has a control, and `BG-S03` one for a wrong count of unavailable controls, one for an inherited state and one for an aria-disabled button whose role takes no disabled state. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `BG-T01` a trusted tap activates each enabled control once, and a tap on a disabled or aria-disabled button sends no click, with a touch-start control and an aria-disabled positive control. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `BG-T02` touch down does nothing, release inside activates once or follows the link once, and moving outside before release cancels, on the first button of each story and the first link of each story with links. Each has a control. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-V01` keyboard focus paints a visible ring on each focusable button, complete over neighboring segments in the segmented and text-wrapping stories, on stacked buttons at 320px and on nested buttons. `BG-V02` enabled labels have at least 4.5:1 contrast in each state. `BG-V03` outline strokes have at least 3:1 contrast in each state. `BG-V04` focus rings have at least 3:1 contrast against their gap and the page beyond them. `BG-V05` the filled current segment differs from the others in lightness. `BG-V06` disabled buttons differ from enabled ones in lightness. Each check has a control. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `BG-V07` forced colors keep button boundaries, labels and focus rings visible. `BG-V08` forced colors paint disabled and aria-disabled buttons and segments in GrayText. `BG-V09` forced colors keep the current segment distinct from the others. Each check has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `BG-W01` button boundaries, labels and focus rings stay visible. `BG-W02` the current segment stays distinct from the others. `BG-W03` disabled and aria-disabled buttons and segments use GrayText. Each runs in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `BG-Z01` controls fit and keyboard use works from 125% to 200% zoom. `BG-Z02` the same at 400% zoom. Each has a control, and `BG-Z02` positive controls for the segmented and nested stories' rows allowed to wrap. |
| `text-zoom.firefox.test.mjs` | `firefox` | `BG-Z03` labels fit at 200% text-only zoom, with a clipping control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openButtonGroup` fixture. |
| `fixture.mjs` | The button group page server, its stories and configurations, the consumer script that records clicks, and the CLI entry. |
| `known-issues.mjs` | The button group's known issues. |
| `assertions.mjs` | Group locators, names and Tab helpers, the current segment, disabled lightness, fit and forced-colors assertions, and the focus ring, text contrast, stroke and ring contrast checks, which run the shared drivers in `#support/color.mjs` with the groups' sentinel and names and `.usa-button` as the neighbors. |
| `speech.mjs` | The native speech parsers: control name and role, built with `createControlSpeech` from `#support/native/speech.mjs`, the list announcement and the current segment's state. |
| `zoom.mjs` | The zoom driver: `openZoomedButtonGroup`, `expectActualZoom` and `expectZoomUnchanged`. |

The keyboard, pointer and tap tests read the recorded clicks and URL with the button suite's `activation.mjs`, and run the Enter, Space, link and mouse release drivers in `#support/activation.mjs` with its recorders and the groups' selectors, names and Tab helper.

## Fixtures

`fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). Each story is rendered from its content JSON, as Storybook does. The sentinels are the `#before-button-group` and `#after-button-group` buttons around each example.

- Variants: `default` (a Back link and a Continue button), `segmented` (a group with a filled Map segment and outlined Hybrid and Satellite segments, then one group per segmented style, including big and outline inverse on dark), `text-wrapping` (long labels that wrap, in a default and a segmented group) and `nested` (a default and a segmented group, each holding two buttons and a nested group of a link and a button).
- Configurations: `disabled`, `aria-disabled`, `segmented-disabled` and `segmented-aria-disabled` set the story file's "Disabled state" control on the Default and Segmented stories.

The consumer script records clicks without handling them. Fixtures never repair product behavior.

## Notes

### Overlapping segments

Segments share their strokes, so the fit check allows neighbors to overlap by the shared strokes plus a pixel of rounding: one 2px stroke at 480px and wider, and two below mobile-lg, where each segment is a stroke wider than its item and the last one pulls back a whole stroke. It reads the breakpoint with the compiled `(min-width: 30em)` query. Anything more is reported as an overlap. The target size check has no allowance: it hit-tests each control for an uncovered 24px square.

### Separators

Two filled segments meet edge to edge, divided only by a 1px line in the fill's dark shade, which measures about 1.3 to 1.5:1 against the fills. No check judges it: each segment is identified by its text label, which meets 4.5:1, and the W3C notes on non-text contrast require no visible boundary around a control its text identifies.

### Focus ring over neighboring segments

`BG-V04` judges the ring where it borders the page. Where a focused segment meets a neighbor, that side of its ring lies over the neighbor's fill, and no check judges it: the ring color is about 2.10:1 against primary and about 1.43 to 1.44:1 against accent-cool, accent-warm, base and secondary, while the top and bottom edges meet 3.20:1 against white. Whether those sides must also meet 3:1 is an open question, so the 1.4.11 row is partly tested.

### Current segment

The first segmented group fills Map and outlines the others, which reads as a choice already made. `BG-S04`, `BG-N05`, `BG-V05`, `BG-V09` and `BG-W02` treat Map as the current choice, and `BG-S04` and `BG-N05` accept either `aria-pressed` or `aria-current` on it. The template ships no toggle behavior, so no check clicks a segment and expects the fill to move.

### Zoom coverage

The zoom project runs the four stories. The configurations share the default and segmented geometry.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `BG-ARIA-DISABLED` | USWDS defect | every environment | `BG-K06`, `BG-P01`, `BG-T01` |
| `BG-CURRENT-FILL-FORCED-COLORS` | USWDS defect | every environment | `BG-V09`, `BG-W02` |
| `BG-CURRENT-STATE-MISSING` | USWDS defect | every environment | `BG-S04`, `BG-N05` |
| `BG-SEGMENTED-ROW-CUT` | USWDS defect | every environment | `BG-R01`, `BG-Z02` |
| `BT-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `BG-V06` |
| `BT-OUTLINE-DISABLED-FORCED-COLORS` | USWDS defect | every environment | `BG-V08`, `BG-W03` |
| `LS-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `BG-N02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `BG-V07`, `BG-V08`, `BG-V09` |

`BT-DISABLED-COLOR-ONLY` and `BT-OUTLINE-DISABLED-FORCED-COLORS` are registered by the button suite: their causes are in the button-disabled mixin and `_usa-button.scss`, which every segment shares. The first switches off `BG-V06` in the segmented disabled and aria-disabled configurations, where the first failure, the accent-cool Map segment, differs from its enabled self by 1.80:1 in label and 1.35:1 in body lightness. The second switches off `BG-V08` and `BG-W03` in the segmented aria-disabled configuration, where the outline segments stay in ButtonText. `LS-VOICEOVER-UNSTYLED-LIST` is registered by the list suite: the group is a `<ul>` with `list-style-type: none` and no `role="list"`, the case that issue describes. It has not yet been confirmed on this group with VoiceOver.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project button-group/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Enabled and aria-disabled buttons and the Back link are reached with Tab, through `tabToLabel` from `#support/native/tab-walk.mjs`, which expects the page to keep focus at each press. Native disabled buttons are skipped by Tab, so the disabled test moves the screen reader's own cursor onto the button, through `readUntil` from `#support/native/cursor-walk.mjs` at most 12 steps, and checks that keyboard focus does not follow. The list test also uses the screen reader's cursor, and interacts once if VoiceOver presents the list as a group to enter.

## Windows high contrast

The `windows-contrast` job of the same workflow installs the real Windows light and dark contrast palettes on a disposable GitHub-hosted runner and runs a headed browser that follows them. The driver refuses to start anywhere else.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The button group takes no input and shows no media, so input, error and media criteria are `not-triggered`. A passing test establishes only its named example, never a whole criterion. Source: [USWDS button group accessibility tests](https://designsystem.digital.gov/components/button-group/accessibility-tests/).
