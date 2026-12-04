# usa-date-picker accessibility tests

Vitest and Playwright tests against the upstream `usa-date-picker` Twig template and compiled USWDS assets, in the shipped `default`, `default-date`, `range-date`, `restricted-date`, `disabled` and `aria-disabled` stories, their configurations and a consumer form example. They check names, roles and states, keyboard and pointer choice in the date, month and year views, focus return and exit, the calendar status region, validation messages, focus rings, contrast and forced colors, reflow at 320px, with text spacing and at browser zoom up to 400%, emulated phone taps, what screen readers announce when the field receives focus and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "date-picker/*"
```

This builds unchanged USWDS source, then runs every `date-picker/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "date-picker/chromium" -t DP-K05
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-A01` axe reports no violations in every story, with the date, month and year views open, with the selected date shown and with disabled dates shown. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-C01` the label, format hint, toggle and calendar navigation carry the shipped names. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-E01` an impossible date, a two-digit year and a date outside the allowed range block submission of the consumer form example with a text message. `DP-E02` the out-of-range error names the allowed dates. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-K01` every date grid key moves focus to its documented date and Enter commits it, including min and max bounds. `DP-K01-clamp` PageDown and Shift+PageDown clamp month ends and leap days. `DP-K02` the named month and year navigation buttons and the month and year views move the calendar and commit the date. `DP-K02-grid` every month and year grid key focuses its documented choice. `DP-K03` Tab skips disabled navigation buttons. `DP-K04` the named 12-year buttons move the year window and disable themselves at the configured bounds. |
| `keyboard-context.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-K07` focusing the field, typing, moving through months and views and choosing a date in the consumer form example cause no submission, navigation or new window, with window and submission controls. |
| `keyboard-disabled.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-K06` disabled and aria-disabled date pickers in the consumer form example: Tab order, typing, toggle activation and submitted values, plus the `disable`, `ariaDisable` and `enable` procedures. |
| `keyboard-exit.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-K05` Escape and selection in the date, month and year views close the calendar, return focus to the field, keep or commit the right value, and Tab then leaves the component. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-L01` the status region announces keyboard help, months, views and the selected date without taking focus, with status region controls. |
| `markup.unit.test.mjs` | `unit` | `DP-M01-template` and `DP-M01` the Twig markup of every story and configuration, each rendered response and the composed consumer form page have valid structure and unique IDs, with a control per validator rule. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `DP-N01` Tab into the field announces its label, an edit role and the mm/dd/yyyy format hint, and no unavailable state. |
| `speech.unit.test.mjs` | `unit` | `DP-N01` controls for the date field speech parser the native tests of this suite and the date range picker use. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-O01` the field and open calendar keep their text and order without CSS. `DP-O02` the date, month and year views show their controls, weekday headers and choices in reading order, with a right-to-left table control. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-P01` the field, toggle and every calendar button are at least 24px or spaced apart at 1280px and 320px. `DP-P02` the toggle, a date and the next month button act only when the mouse is released on them. `DP-P03` visible labels are part of the field and calendar button names. Each has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-R01` the field and every calendar view fit at 320px while choosing a date. `DP-R02` the same with text spacing applied. Each has a view fit control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-S01` the field and toggle expose names, roles and the format hint. `DP-S02` the calendar grid exposes named navigation, weekday headers and dates. `DP-S03` the chosen date and today are exposed. `DP-S04` dates outside the allowed range are exposed as disabled. `DP-S05` the month and year views expose the shown choice as selected. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `DP-T01` rotation keeps the chosen date and the date picker stays usable. `DP-T02` single-finger taps open the calendar, change the month and choose a date. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `DP-T03` the toggle, the next month button and a date act only on release, and a move outside or a cancelled touch activates nothing. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `DP-V01` painted focus rings on the field, toggle, dates, choices and navigation, with focus paint controls. `DP-V02` text contrast in every view and on selected choices. `DP-V03` boundary and icon contrast, with symbol paint, icon contrast and boundary controls. `DP-V04` calendar focus rings contrast with adjacent colors, with a ring contrast control. `DP-V05` selected choices differ in lightness or by an outline, and adjacent-month and disabled dates in lightness, with use of color controls. `DP-V06` forced colors keep the toggle and navigation icons and the selected date outline painted. `DP-V07` each focus stop stays in view and uncovered, also in a short window, with in-view controls. `DP-V08` forced colors keep keyboard focus on the field, calendar choices, toggle and navigation buttons painted. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `DP-W01` installed light and dark palettes keep the field border and icons painted. `DP-W02` they keep field, date, toggle and navigation focus painted. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `DP-Z01` the field and every calendar view fit and keyboard entry works from 125% to 200% zoom, with a clipped text control. `DP-Z02` the same at 400% zoom, with controls for a page past the viewport, an offscreen calendar and a clipped date grid. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openDatePicker` fixture, on the fixed clock. |
| `fixture.mjs` | The date picker page server, its variants, configurations and integrations, the raw Twig markup for the markup test and the CLI entry. |
| `clock.mjs` | The UTC time zone and the fixed clock every browser context uses. |
| `calendar.mjs` | Field, toggle and calendar selectors, the date formatter and keyboard opening of the calendar and its month and year views. |
| `fit.mjs` | The calendar view fit assertion and `expectFieldContentFits`, which passes the date picker's text, controls, field and open calendar to `expectFieldsAndTextFit` from `#support/layout.mjs`. |
| `disabled.mjs` | The disabled and aria-disabled states. |
| `grid.mjs` | The calendar grid check: named navigation, weekday headers and dates exposed through the accessibility tree. |
| `reading-order.mjs` | The calendar's expected reading order without CSS and its check. |
| `speech.mjs` | The date field speech check: one capture names the field's own label and no other, an edit role, the mm/dd/yyyy format hint and no unavailable state. |
| `zoom.mjs` | The zoom driver: `openZoomedDatePicker`, `expectActualZoom` and the `dateButtons` locator. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with documented parameters only, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `default-date`, `range-date`, `restricted-date`, `disabled` and `aria-disabled`, one per upstream story.
- Configurations: `leap-boundary`, `year-boundary`, `month-end`, `leap-day` and `year-window-bounds` set a default date and bounds for calendar edge cases. `disabled-preset` and `aria-disabled-preset` add the `default-date` date to the disabled states.
- Integrations: `form` (`?form=1`) wraps any variant or configuration in a consumer form example that records submissions instead of navigating.
- `?api=1` inlines an esbuild bundle of the unchanged `packages/usa-date-picker/src/index.js`, because the compiled `uswds.min.js` does not expose the documented `disable`, `ariaDisable` and `enable` procedures.
- Sentinels: `#before-date-picker` and `#after-date-picker`.

Every browser context uses the UTC time zone and a fixed clock of June 15, 2026 at 12:00 UTC (`clock.mjs`), so "today" and every expected date are stable.

## Notes

### Emulated devices

The touch tests run on emulated Pixel 7 and iPhone 13 viewports with trusted browser tap input. `tap-cancellation.chromium-touch.test.mjs` sends separate trusted touch phases through Chromium CDP, because Playwright's touchscreen exposes tap only. Neither is evidence of physical-device behavior.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `DP-ADJACENT-MONTH-CONTRAST` | USWDS defect | `webkit` | `DP-V05` |
| `DP-CALENDAR-FOCUS-CONTRAST` | USWDS defect | every environment | `DP-V04` |
| `DP-ICON-FOCUS-CLIPPED-FORCED-COLORS` | USWDS defect | every environment | `DP-V08`, `DP-W02` |
| `DP-MONTH-YEAR-STATE-MISSING` | USWDS defect | every environment | `DP-S05` |
| `DP-RANGE-SUGGESTION-MISSING` | USWDS defect | every environment | `DP-E02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `DP-V06`, `DP-V08` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project date-picker/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else. Screen readers speak the format hint's slashes differently, so the field speech check in `speech.mjs` compares the hint with slashes and spoken "slash" removed.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette and waits for the browser to follow it. One test checks the field border and the toggle and navigation icons; one checks keyboard focus on the field and a date; and one checks keyboard focus on the toggle and each navigation button.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). A passing test establishes only its named example, never a whole criterion. Sources: [W3C date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/), [USWDS date picker checklist](https://designsystem.digital.gov/components/date-picker/accessibility-tests/).
