# usa-date-range-picker accessibility tests

Vitest and Playwright tests against the upstream `usa-date-range-picker` Twig template and compiled USWDS assets, in the shipped `default`, `default-date`, `restricted-date`, `disabled` and `aria-disabled` stories and a consumer form example. They check what the range adds to the date picker: how choosing one date limits the other calendar, how the range start, end, dates inside the range and the range preview are painted and exposed, both labels, hints and validation messages, focus moving between the two pickers and their calendars and both status regions, along with names, roles and states, focus rings, contrast and forced colors, reflow at 320px, with text spacing and at browser zoom up to 400%, emulated phone taps, what screen readers announce when each field receives focus and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "date-range-picker/*"
```

This builds unchanged USWDS source, then runs every `date-range-picker/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "date-range-picker/chromium" -t DR-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-A01` axe reports no violations in every story, with the start calendar open, with the range preview shown, with the range shown in either calendar and with disabled dates shown. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-C01` both labels, format hints, toggles and calendar navigations carry the shipped names. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-E01` an end date before the start date, a start date after the end date, an impossible end date and a start date outside the allowed range block submission of the consumer form example with a text message. `DR-E02` the end-before-start error names the start date and the out-of-range error names the allowed dates. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-K01` Tab visits the start field, its toggle, the end field and its toggle, and Shift+Tab reverses. `DR-K02` a start date chosen by keyboard becomes the earliest date the end calendar reaches, also inside the allowed dates. `DR-K03` an end date chosen by keyboard becomes the latest date the start calendar reaches. |
| `keyboard-context.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-K06` focusing each field keeps both calendars closed, and focusing, typing both dates and choosing a start or end date in the consumer form example cause no submission, navigation or new window, with window and submission controls. |
| `keyboard-disabled.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-K05` disabled and aria-disabled date range pickers in the consumer form example: Tab order, clicks, toggle activation and submitted values. |
| `keyboard-exit.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-K04` in each calendar, Tab stays inside, Escape returns focus to its own field unchanged, and choosing a date returns focus to its own field before Tab moves on. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-L01` each calendar announces keyboard help, months and the selected end date in its own status region without taking focus while the other region stays silent, with status region controls. |
| `markup.unit.test.mjs` | `unit` | `DR-M01-template` and `DR-M01` the Twig markup of every story, each rendered response and the composed consumer form page have valid structure and unique IDs, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `DR-N01` Tab into each field announces its own label and not the other field's, an edit role and the mm/dd/yyyy format hint, and no unavailable state. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-O01` both fields and the open start or end calendar, with the range or its preview, stay visible real text in reading order without CSS. `DR-O02` the date, month and year views of both calendars show their controls, weekday headers and choices in reading order, with a right-to-left table control. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-P01` both fields and toggles, every button of the start calendar, the enabled buttons of the end calendar and the month and year choices of both calendars are at least 24px or spaced apart at 1280px and 320px. `DR-P02` each toggle, the next month button and an end date act only when the mouse is released on them. `DR-P03` visible labels are part of both field names and the calendar button names. Each has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-R01` both fields and every view of both calendars fit at 320px while choosing a range. `DR-R02` the same with text spacing applied. Each has a view fit control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-S01` each field and toggle exposes its own name, role and format hint. `DR-S02` dates before the start date, after the end date and outside the allowed dates are exposed as disabled, and the accessibility tree holds exactly that many disabled dates. `DR-S03` both ends of the range are exposed as selected in both calendars. `DR-S04` both calendar grids expose named navigation, weekday headers and dates. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `DR-T01` rotation keeps the chosen start date and the range stays usable. `DR-T02` single-finger taps open both calendars, change the month and choose a range. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `DR-T03` the end toggle, the next month button and an end date act only on release, and a move outside or a cancelled touch activates nothing. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-V01` painted focus rings on both fields and toggles, the navigation and selection buttons, month and year choices and year navigation of both calendars, the range dates and the keyboard preview, with focus paint controls. `DR-V02` text contrast of both labels, hints and typed dates and of every view of both calendars, and of the range, both previews and the hovered date, on the painted range and previews. `DR-V03` field border, toggle icon and calendar navigation icon contrast, with symbol paint, icon contrast and boundary controls. `DR-V04` range date focus rings contrast with adjacent colors, with a ring contrast control. `DR-V05` the range start and end and dates inside the range and both previews differ in lightness or by an outline, and dates before the start date in lightness, with use of color controls. `DR-V07` each focus stop in both pickers stays in view and uncovered, also in a short window, with in-view controls. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `DR-V06` forced colors keep both toggle icons and the outline of the range and the keyboard preview painted, with a date outline control. `DR-V08` forced colors keep keyboard focus on both fields, toggles and range dates painted. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `DR-W01` installed light and dark palettes keep both field borders, the icons and the range outline painted. `DR-W02` they keep field, date, toggle and navigation focus painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `DR-Z01` both fields and every calendar view fit and keyboard entry of a range works from 125% to 200% zoom, with a clipped text control. `DR-Z02` the same at 400% zoom, with a field fit control that accepts both fields in a 320px viewport and rejects a 600px main region, and view fit controls for an offscreen calendar and a clipped date grid. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openDateRangePicker` fixture, on the date picker's fixed clock. |
| `fixture.mjs` | The date range picker page server, its variants and integrations, the raw Twig markup for the markup test and the CLI entry. |
| `range.mjs` | Start and end picker selectors, the date button locator, keyboard opening, typing, choosing a start date, the keyboard range preview and the range marks reader. |
| `fit.mjs` | The assertion that both fields and the text around them fit the zoomed viewport. |
| `zoom.mjs` | The zoom driver: `openZoomedDateRangePicker` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with documented parameters only, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `default-date` (March 6 to 15, 1995), `restricted-date` (limited to March 6 through 15, 1995), `disabled` and `aria-disabled`, one per upstream story.
- Integrations: `form` (`?form=1`) wraps any variant in a consumer form example that records submissions instead of navigating.
- Sentinels: `#before-date-range-picker` and `#after-date-range-picker`.

Every browser context uses the date picker's UTC time zone and fixed clock of June 15, 2026 at 12:00 UTC, so "today" and every expected date are stable.

## Notes

### Shared date picker modules

The range is two date pickers, so the suite imports the date picker's clock, calendar selectors and view opening, fit, disabled state, grid, reading order, field speech and zoom helpers from `#components/usa-date-picker/*` and scopes them to one picker with `range.mjs`. The helpers they shared that are not specific to the date picker are in the engine: the focus assertion `expectFocusMatches` in `#support/focus.mjs`; the icon, focus ring contrast and choice paint checks, `expectCssIconPainted`, `expectFocusRingContrastAfter`, `expectChoiceOutlined` and `expectChoiceStandsOut`, in `#support/color.mjs`; `expectTextUnclipped` in `#support/layout.mjs`; `clickCenterInViewport` in `#support/pointer.mjs`; keyboard form submission, `submitWithKeyboard`, in `#support/forms.mjs`; the test-only page runner `withPage` in `#support/zoom/driver.mjs`; and the table row runner `forRow` in `#support/rows.mjs`. A defect in code the date picker owns keeps the date picker's `DP-` known issue, and the range tests it affects carry that tag rather than a `DR-` twin.

### Two status regions

Each picker has its own polite status region, so the status test checks that a calendar speaks in its own region and leaves the other silent.

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. Both toggles share the name "Toggle calendar", so each tap is scoped to its picker. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `DP-CALENDAR-FOCUS-CONTRAST` | USWDS defect | every environment | `DR-V04` |
| `DP-ICON-FOCUS-CLIPPED-FORCED-COLORS` | USWDS defect | every environment | `DR-V08`, `DR-W02` |
| `DP-RANGE-SUGGESTION-MISSING` | USWDS defect | every environment | `DR-E02` |
| `DR-RANGE-STATE-MISSING` | USWDS defect | every environment | `DR-S03` |
| `DR-WITHIN-RANGE-CONTRAST` | USWDS defect | every environment | `DR-V05` |
| `DR-WITHIN-RANGE-CONTRAST-FORCED-COLORS` | USWDS defect | `firefox` | `DR-V06` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `DR-V06`, `DR-V08` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project date-range-picker/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else. Screen readers speak the format hint's slashes differently, so the date picker's field speech check in `#components/usa-date-picker/speech.mjs` compares the hint with slashes and spoken "slash" removed, and each field's speech must name its own label and not the other field's.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette and waits for the browser to follow it. One test checks both field borders, the toggle and forward navigation icons and the outline of the range start, end and a date inside the range; one checks keyboard focus on both fields and a range date; and one checks keyboard focus on both toggles and each navigation button.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). A passing test establishes only its named example, never a whole criterion. Rotation and single-finger taps are `device-emulation`, as for the date picker. Error prevention for legal and financial submissions is `consumer-page`, since the range adds no review step the date picker lacks. Sources: [W3C date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/), [USWDS date range picker checklist](https://designsystem.digital.gov/components/date-range-picker/accessibility-tests/).
