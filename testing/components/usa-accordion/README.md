# usa-accordion accessibility tests

Vitest and Playwright tests against the real `usa-accordion` Twig template and compiled USWDS assets, in the shipped `default`, `bordered`, `multiselectable`, `icon-start` and `icon-end` stories and in consumer examples. They check each button's role, name and expanded state against its panel, the heading structure and reading order, Enter, Space, Tab and Shift+Tab, mouse and touch cancellation, focus rings, text and icon contrast, the icon shape as the state cue, reflow at 320px, text spacing, target size, browser zoom up to 400%, forced colors and screen reader announcements. The suite is meant as the model for other disclosure widgets: a button that shows and hides a region. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "accordion/*"
```

This builds unchanged USWDS source, then runs every `accordion/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "accordion/chromium" -t AC-K05
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-A01` axe reports no violations in every story, before and after the keyboard opens a panel. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-K01` to `AC-K04` Enter and Space open and close each panel, in single-select and multiselectable modes. `AC-K05` and `AC-K06` Tab and Shift+Tab visit each button and open panel content in order and leave the accordion. `AC-K07` focus alone changes nothing, with a control for a panel that opens on focus. |
| `markup.unit.test.mjs` | `unit` | `AC-M01-template` and `AC-M01` the Twig markup and each rendered response have valid structure and unique IDs, with a control per validator rule. `AC-M02` each button controls one unique panel that follows its heading, with structure controls. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `AC-N01` Tab announces the open button's name, role and expanded state. `AC-N02` and `AC-N03` Enter and Space announce the new state. |
| `speech.unit.test.mjs` | `unit` | `AC-N01` to `AC-N03` controls for the spoken-text parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-O01` without CSS, each heading and button is read before its open panel and closed panels are not read, with a control for an exposed closed panel. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-P01` a mouse press toggles nothing until release on the button, and releasing away cancels. `AC-P02` each button holds an uncovered 24 by 24 square, with an undersized button control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-R01` long titles wrap clear of the icon at 320px with the icon at the start or the end, with controls for unwrapped titles, titles under the icon and buttons past the viewport edge. `AC-R02` text spacing keeps titles, panels and toggling usable, with a clipping control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-S01` each button is named by its visible title. `AC-S02` expanded states match their panels on load. `AC-S03` each button is the only content of a heading at one level. `AC-S04` each button controls the panel after its heading. `AC-S05` icons are decorative CSS, with a control for an icon that adds text. `AC-S06` expanded states follow each click. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `AC-T01` a trusted single-finger tap toggles only its own panel. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `AC-T02` a touch press toggles nothing until release on the button, and moving outside before release cancels. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `AC-V01` keyboard focus paints a ring on each open and closed button. `AC-V02` and `AC-V03` text and icon contrast, idle and hovered. `AC-V04` focus ring contrast. `AC-V05` icon shape shows the state without color. `AC-V06` emulated forced colors keep boundaries, icons and focus visible. `AC-V07` the activated button stays in view when a taller panel above it closes. Each check has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `AC-W01` installed light and dark palettes keep button boundaries, icons and keyboard focus visible. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `AC-Z01` titles and panels fit and the keyboard toggles at 200% zoom. `AC-Z02` the same at 400% with titles clear of the icon, with a fit control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openAccordion` fixture. |
| `fixture.mjs` | The accordion page server, its variants and integrations, and the CLI entry. |
| `assertions.mjs` | The titles, button and panel locators, focus and Tab helpers, and the open panel check. |
| `paint.mjs` | Pixel measurements of buttons, icons and focus rings, and the text contrast, icon state and forced-colors checks. |
| `fit.mjs` | The accordion fit check and the icon clearance check. |
| `speech.mjs` | The spoken-text parsers for the button's name, role and expanded state. |
| `zoom.mjs` | The zoom driver: `openZoomedAccordion` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). Consumer examples change only documented parameters. Fixtures never repair product behavior.

- Variants: `default`, `bordered`, `multiselectable`, `icon-start` and `icon-end`.
- Integrations: `linked` puts a link in the open first panel. `long-title` and `long-title-end` give every button a title that must wrap beside the icon. `long-panel` makes the first two panels taller than the viewport.
- Sentinels: `#before-accordion` and `#after-accordion` sit before and after the example and give Tab a known start and end.

## Notes

### Viewport clipping

USWDS sets `overflow-x: hidden` on `body`, so content past the right edge is clipped rather than scrollable. The fit checks therefore also require every button, the open panel and their text to lie inside the viewport, not only `scrollWidth <= clientWidth`.

### Zoomed screenshots

Chromium tab zoom breaks Playwright's clipped screenshots, so `resize.zoom.test.mjs` captures the whole viewport through the DevTools protocol and samples the center of each px.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `AC-FOCUS-CONTRAST` | USWDS defect | every environment | `AC-V04` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `AC-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project accordion/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else. Empty or ambiguous speech fails. A state-only announcement after Enter or Space passes only when the same button's name and role were spoken on Tab and the key activated that button with exactly one trusted click. NVDA browse mode runs the button's default action instead of passing the key through, so the probe watches for the resulting click, not a keydown; the browser tests (`AC-K01` to `AC-K04`) cover key delivery.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners. Each test applies the installed `hcwhite.theme` or `hcblack.theme` palette, requires exact agreement between the OS palette and the browser's `Canvas` and `CanvasText`, then checks button boundaries, icon shapes and the Tab focus ring in pixels without browser forced-color emulation, in the default and icon-end stories. The saved desktop settings are restored afterward.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). Content a site places inside a panel is the site's to check, so criteria about media, links and form fields are `not-triggered`. A passing test establishes only its named scenario, never a whole criterion. Sources: [W3C accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/), [USWDS accordion checklist](https://designsystem.digital.gov/components/accordion/accessibility-tests/).
