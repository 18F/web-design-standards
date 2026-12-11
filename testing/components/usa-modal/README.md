# usa-modal accessibility tests

Vitest and Playwright tests against the real `usa-modal` Twig template and compiled USWDS assets, in the shipped `default`, `large`, `forced-action` and `nested-form` stories and in consumer examples. They check the dialog's role, name, description and hidden background, the shipped names and reading order, opening, Tab wrapping, Escape and focus return, the date picker and combo box inside a dialog, mouse and touch cancellation, target size, focus rings, text and icon contrast, labels without hue, focus not obscured, reflow at 320px, text spacing, browser zoom up to 400%, forced colors, consumer error handling and screen reader announcements. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "modal/*"
```

This builds unchanged USWDS source, then runs every `modal/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "modal/chromium" -t MD-K03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-A01` axe reports no violations with each story's dialog open. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-C01` the opener, heading, actions and icon-only close button carry the shipped names. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-E01` only choosing Delete request deletes the stored request in the delete request example. `MD-E02` and `MD-E03` the contact form example names a missing field and the fix, and correcting it removes the error and confirms the save. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-K01` and `MD-K11` Enter and Space on the opener open the dialog. `MD-K02` each action and the close button close it and refocus the opener. `MD-K03` Tab and Shift+Tab wrap inside the dialog. `MD-K04` Escape closes it, and `MD-K05` the forced-action dialog ignores Escape. `MD-K06` focus returns to whichever opener opened it, `MD-K07` `data-focus` chooses the initial focus, `MD-K10` focus and typing change no context, and `MD-K12` focus moves past a removed opener. |
| `keyboard-nested-form.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-K08` choosing a date or combo box option with the keyboard keeps the dialog open. `MD-K08-escape` the first Escape closes only the calendar or list. `MD-K09` Tab and Shift+Tab from the open calendar or list stay inside the dialog. |
| `markup.unit.test.mjs` | `unit` | `MD-M01-template` and `MD-M01` the Twig markup, each rendered response and every consumer example page have valid structure and unique IDs, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `MD-N00` prerequisite on a plain button-role anchor. `MD-N01` the opener is spoken as a button and opening announces the dialog role, heading and description. `MD-N02` reading forward from the heading reaches the warning before the first action. `MD-N03` Tab cycles through the dialog controls. `MD-N04` closing returns focus and speech to the opener. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-O01` without CSS, the heading, prose, form fields and actions stay visible real text in reading order. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-P01` the dialog chrome, nested field controls, calendar and options are at least 24 by 24 or spaced apart at 1280px and 320px, with a control, and `MD-P01-equivalent` the full-size date field replaces the small calendar days. `MD-P02` an overlay click never reaches a background control and Tab stays inside the dialog after one. `MD-P03` and `MD-P03-overlay` a mouse press on the opener, an action or the overlay acts only on release. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-R01` each story and long content fit at 320px and still close by keyboard. `MD-R02` text spacing keeps them readable and closable at 320px. Each check has a control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-S01` the dialog is named by its heading, described by its prose and hidden when closed. `MD-S02` closed dialog controls leave the accessibility tree and Tab order. `MD-S03` and `MD-S05` an open dialog hides every background region and closing restores each one. `MD-S04` the nested fields keep their labels and the date format hint. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `MD-T01` each story keeps its content and a tappable exit in portrait and landscape, with a reach control. `MD-T02` single taps open and close the dialog. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `MD-T03` a cancelled or dragged-away touch on the opener, a dialog button or the overlay does nothing, and a release acts. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-V01` keyboard focus paints a ring on the opener and each dialog control. `MD-V02` text has at least 4.5:1 contrast in every state. `MD-V03` the close X, its focus ring and the field boundaries have at least 3:1 contrast. `MD-V04` footer labels and the close X shape carry meaning without hue. `MD-V05` forced colors keep labels, the close X, boundaries and focus rings painted. Each check from `MD-V01` to `MD-V04` has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `MD-V06` in a 390 by 400px viewport, Tab and Shift+Tab keep each focused control partly visible in the long content and sticky content examples, with a failing and a passing control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `MD-W01` installed light and dark palettes keep the close button's keyboard focus ring painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `MD-Z01` each story keeps its content, controls and exit from 125% to 200% zoom, and every long content section scrolls into view at 200%. `MD-Z02` the same fit and reach at 400%, with a clipping control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openModal` fixture. |
| `dialog.mjs` | The selectors, shipped copy, open and closed checks and the keyboard walks. |
| `fixture.mjs` | The modal page server, its variants and integrations, the native prerequisite page and the CLI entry. |
| `known-issues.mjs` | The suite's known issues. |
| `zoom.mjs` | The zoom driver: `openZoomedModal`. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with the parameters of each shipped story, chosen with the `variant` query parameter (default `default`). The template points its sprite at Storybook's `./img` folder; the fixture rewrites that one path to the served sprite, as a consumer would. Integrations are served through the same parameter and build on the unchanged default story, adding only content or documented configuration. Fixtures never repair product behavior.

- Variants: `default`, `large`, `forced-action` and `nested-form` (the default dialog with a date picker and combo box).
- Integrations: `multiple-openers` adds a second opener. `removed-opener` removes the opener while the dialog is open. `background-state` adds body-level regions with different `aria-hidden` values. `heading-focus` marks the heading with `data-focus`. `long-content` makes the dialog taller than the viewport, and `sticky-content` adds a sticky note over it. `delete-request` stores a request that only Delete request removes. `contact-form` validates a required name field.
- Sentinels: `#before-modal` and `#after-modal` sit before and after the example and give Tab a known start and end.

## Notes

### Forced colors in the nested form

In forced colors the date picker marks its focused calendar button by recoloring the masked icon rather than drawing a ring, so the modal's forced-color ring check skips that one control; the date picker suite owns it.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `MD-BACKGROUND-EXPOSED` | USWDS defect | every environment | `MD-S03` |
| `MD-FOCUS-TRAP-OPTION-TAB` | USWDS defect | `macos-voiceover` | `MD-N03`, `MD-N04` |
| `MD-FORCED-ACTION-FOCUS-TRAP` | USWDS defect | every environment | `MD-P02` |
| `MD-NESTED-ESCAPE` | USWDS defect | every environment | `MD-K08-escape` |
| `MD-NESTED-FOCUS-TRAP` | USWDS defect | every environment | `MD-K03`, `MD-K09` |
| `MD-REMOVED-OPENER-FOCUS-LOST` | USWDS defect | every environment | `MD-K12` |
| `MD-VOICEOVER-DIALOG-DESCRIPTION` | Platform limitation | `macos-voiceover` | `MD-N01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `MD-V05` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project modal/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else. Only the default and forced-action stories run. The driver has no heading command, so `MD-N02` opens the `heading-focus` example and reads forward from the heading; the shipped initial focus is the first action, which comes after the warning.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners. Each test applies an installed light or dark palette, requires agreement between the OS palette and the browser, opens the default dialog by keyboard and checks the close button's focus ring in pixels against the dialog, without browser forced-color emulation. The saved desktop settings are restored afterward.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). Error handling inside a dialog is checked on consumer examples, because the fields and messages belong to the site. A passing test establishes only its named example, never a whole criterion. Sources: [W3C dialog (modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [USWDS modal checklist](https://designsystem.digital.gov/components/modal/accessibility-tests/).
